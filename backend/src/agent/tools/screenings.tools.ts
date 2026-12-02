// Tools de FUNCIONES (modelo de Nacho Abranchuk) para el agente. Solo lectura: cualquier usuario logueado
// puede consultar la cartelera y los asientos libres, igual que en la vista publica /funciones.
// Igual que las tools de peliculas, llaman al MISMO service que la API REST (GET /api/screenings).
import { tool } from "langchain";
import { z } from "zod";
import { isValidObjectId } from "mongoose";
import * as screeningsService from "../../services/screenings.service.js";
import * as moviesService from "../../services/movies.service.js";
import { listMoviesSchema } from "../../schemas/movie.schema.js";
import { listScreeningsSchema } from "../../schemas/screening.schema.js";
import { FORMATS, IScreeningDocument } from "../../models/Screening.js";
import { rowLetter } from "../../lib/seats.js";
import { withoutNulls } from "./without-nulls.js";

// Pocas por respuesta: el resultado de la tool vuelve al LLM en la siguiente vuelta y el plan gratuito
// de Groq tiene un limite de tokens por minuto. Para ver mas, el usuario filtra por dia o pelicula.
const MAX_RESULTS = 8;
const TIME_ZONE = "America/Argentina/Buenos_Aires"; // UTC-3 todo el año

// La hora ya va formateada en hora de Argentina: el modelo no tiene que convertir zonas horarias
// (y si lo intenta, se equivoca).
const formatWhen = (date: Date) =>
  date.toLocaleString("es-AR", {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

// La pelicula llega populada (title, director...). Puede ser null si se elimino.
const movieTitle = (s: IScreeningDocument) =>
  (s.movie as unknown as { title?: string } | null)?.title ?? "Pelicula no disponible";

// Compacto a proposito (menos tokens): formato y subtitulos juntos, asientos como "85 de 96".
function toSummary(s: IScreeningDocument) {
  return {
    id: s._id.toString(),
    movie: movieTitle(s),
    when: formatWhen(s.startsAt),
    room: s.room,
    format: s.subtitled ? `${s.format} subtitulada` : s.format,
    price: s.price,
    freeSeats: `${s.availableSeats} de ${s.rows * s.seatsPerRow}`,
  };
}

// Asientos libres por fila, comprimidos en rangos: { A: "1-3, 6, 9-12", B: "todos" }.
// Le alcanza al modelo para responder "¿hay 2 juntos en la fila C?" sin mandarle 200 asientos sueltos.
function freeSeatsByRow(s: IScreeningDocument): Record<string, string> {
  const occupied = new Set(s.occupiedSeats);
  const result: Record<string, string> = {};
  for (let r = 0; r < s.rows; r++) {
    const letter = rowLetter(r);
    const free: number[] = [];
    for (let n = 1; n <= s.seatsPerRow; n++) if (!occupied.has(`${letter}${n}`)) free.push(n);

    if (free.length === s.seatsPerRow) {
      result[letter] = "todos";
      continue;
    }
    if (free.length === 0) {
      result[letter] = "ninguno";
      continue;
    }
    const ranges: string[] = [];
    let start = free[0];
    let prev = free[0];
    for (const n of [...free.slice(1), Infinity]) {
      if (n === prev + 1) {
        prev = n;
        continue;
      }
      ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
      start = prev = n;
    }
    result[letter] = ranges.join(", ");
  }
  return result;
}

// Filtros que puede usar el modelo (.nullish(): ver without-nulls.ts).
const filtersSchema = z.object({
  title: z.string().trim().max(120).nullish().describe("Texto del titulo de la pelicula (ej: 'interstellar')"),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullish()
    .describe("Dia en formato AAAA-MM-DD (hora de Argentina). Sin fecha: todas las funciones desde ahora"),
  format: z.enum(FORMATS).nullish().describe("Formato: 2D, 3D o IMAX"),
});

export const listScreeningsTool = tool(
  async (args) => {
    console.log(`[⑥ tool] list_screenings args (ya validados por Zod): ${JSON.stringify(args)}`);
    const { title, date, format } = withoutNulls(args);

    // Rango de fechas: un dia puntual (00:00 a 24:00 en Argentina) o desde ahora en adelante.
    const from = date ? new Date(`${date}T00:00:00-03:00`) : new Date();
    const to = date ? new Date(from.getTime() + 24 * 60 * 60 * 1000) : null;

    // El modelo conoce titulos, no ids: se buscan las peliculas con el mismo service del catalogo.
    let movieIds: (string | undefined)[] = [undefined];
    if (title) {
      const { data } = await moviesService.listMovies(listMoviesSchema.parse({ search: title, limit: 5 }));
      if (data.length === 0) return `No hay ninguna pelicula en el catalogo que coincida con "${title}".`;
      movieIds = data.map((m) => m._id.toString());
    }

    const found: IScreeningDocument[] = [];
    let total = 0;
    for (const movie of movieIds) {
      const { data, meta } = await screeningsService.listScreenings(
        listScreeningsSchema.parse({ movie, format, from, limit: 50, sortOrder: "asc" })
      );
      const inRange = to ? data.filter((s) => s.startsAt < to) : data;
      found.push(...inRange);
      total += to ? inRange.length : meta.total;
    }
    found.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());

    const shown = found.slice(0, MAX_RESULTS);
    console.log(`[⑥ tool] list_screenings → ${shown.length} de ${total} funciones`);
    return JSON.stringify({ total, shown: shown.length, screenings: shown.map(toSummary) });
  },
  {
    name: "list_screenings",
    description:
      "Lista las proximas funciones de la cartelera (dia y hora en Argentina, sala, formato, precio y asientos libres). " +
      "Filtros opcionales: titulo de la pelicula, un dia puntual y formato. Devuelve el total y hasta 8 resultados.",
    schema: filtersSchema,
  }
);

export const getScreeningSeatsTool = tool(
  async ({ id }) => {
    console.log(`[⑥ tool] get_screening_seats id=${id}`);
    if (!isValidObjectId(id)) return "El id no es valido.";

    const found = await screeningsService.findScreeningById(id);
    // Las funciones dadas de baja (o de peliculas dadas de baja) no existen para el agente, igual que en la cartelera.
    const movie = found?.movie as unknown as { active?: boolean } | null;
    const screening = found && found.active !== false && movie && movie.active !== false ? found : null;
    console.log(`[⑥ tool] get_screening_seats → ${screening ? "encontrada" : "no existe"}`);
    if (!screening) return "No existe una funcion con ese id.";

    return JSON.stringify({
      ...toSummary(screening),
      rows: screening.rows,
      seatsPerRow: screening.seatsPerRow,
      freeSeatsByRow: freeSeatsByRow(screening),
    });
  },
  {
    name: "get_screening_seats",
    description:
      "Trae una funcion por su id con el detalle de asientos libres por fila (filas con letras desde A, la A es la mas " +
      "cercana a la pantalla). Usala para preguntas sobre asientos: cuales hay libres, si hay juntos, en que fila.",
    schema: z.object({ id: z.string().describe("El id de la funcion (obtenido con list_screenings)") }),
  }
);
