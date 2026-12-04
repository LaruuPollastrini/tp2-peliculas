// Tools de FUNCIONES (modelo de Nacho Abranchuk) para el agente.
//   - Lectura (cualquier usuario logueado): cartelera y asientos libres, como la vista publica /funciones.
//   - Administracion (solo admin, chequeado ADENTRO de la tool): dar de baja / reactivar una funcion y
//     marcar asientos ocupados o libres (ej: entradas vendidas en boleteria).
// Igual que las tools de peliculas, llaman al MISMO service que la API REST (/api/screenings).
import { tool, type ToolRuntime } from "langchain";
import { z } from "zod";
import { isValidObjectId } from "mongoose";
import * as screeningsService from "../../services/screenings.service.js";
import { ScreeningValidationError } from "../../services/screenings.service.js";
import * as moviesService from "../../services/movies.service.js";
import { listMoviesSchema } from "../../schemas/movie.schema.js";
import { listScreeningsSchema } from "../../schemas/screening.schema.js";
import { FORMATS, IScreeningDocument } from "../../models/Screening.js";
import { rowLetter } from "../../lib/seats.js";
import { withoutNulls } from "./without-nulls.js";
import { AgentContext, isAdmin } from "../context.js";

const FORBIDDEN = "Permiso denegado: solo un administrador puede modificar funciones.";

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
    // Solo aparece en las dadas de baja (las ve un admin con include_inactive).
    ...(s.active === false ? { inactive: true } : {}),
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
  include_inactive: z
    .boolean()
    .nullish()
    .describe("Solo administradores: true para incluir las funciones dadas de baja (por ejemplo, para reactivarlas)"),
});

export const listScreeningsTool = tool(
  async (args, runtime: ToolRuntime<unknown, AgentContext>) => {
    console.log(`[⑥ tool] list_screenings args (ya validados por Zod): ${JSON.stringify(args)}`);
    const { title, date, format, include_inactive } = withoutNulls(args);
    // Igual que la API: las dadas de baja solo las ve un admin. Para un user el flag se ignora.
    const status = include_inactive && isAdmin(runtime.context) ? "all" : "active";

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
        listScreeningsSchema.parse({ movie, format, from, status, limit: 50, sortOrder: "asc" })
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

// ── Administracion (solo admin) ──────────────────────────────────────────────────────────────
// Los errores se DEVUELVEN como texto: el LLM los lee y se los explica al usuario.
// Crear o editar una funcion completa (pelicula, sala, horario, precio) queda en el panel: tiene
// muchos campos y conviene verlos en un formulario. Lo del dia a dia si se puede pedir por chat.

const seatSchema = z.string().regex(/^[A-Z]\d{1,2}$/);

export const setScreeningActiveTool = tool(
  async ({ id, active }, runtime: ToolRuntime<unknown, AgentContext>) => {
    console.log(`[⑥ tool] set_screening_active id=${id} active=${active} por ${runtime.context?.user.email}`);
    if (!isAdmin(runtime.context)) return FORBIDDEN;
    if (!isValidObjectId(id)) return "El id no es valido.";

    // Baja LOGICA o reactivacion: las dos se pueden deshacer. La baja fisica queda solo en el panel,
    // con su ventana de confirmacion.
    const screening = active
      ? await screeningsService.updateScreening(id, { active: true })
      : await screeningsService.deactivateScreening(id);
    console.log(`[⑥ tool] set_screening_active → ${screening ? "ok" : "no existe"}`);
    if (!screening) return "No existe una funcion con ese id.";
    const { movie, when, room } = toSummary(screening);
    return active
      ? `Funcion reactivada: ${movie}, ${when}, ${room}. Ya se ve en la cartelera.`
      : `Funcion dada de baja: ${movie}, ${when}, ${room}. Ya no se ve en la cartelera; se puede reactivar.`;
  },
  {
    name: "set_screening_active",
    description:
      "Solo administradores. Da de baja (active=false) o reactiva (active=true) una funcion por su id. Usala SOLO si " +
      "el usuario lo pide explicitamente. Busca el id con list_screenings (para reactivar, con include_inactive=true); " +
      "si hay mas de una funcion que coincide, NO la llames: mostra las opciones y pedi que aclare.",
    schema: z.object({
      id: z.string().describe("El id de la funcion (obtenido con list_screenings)"),
      active: z.boolean().describe("false = dar de baja, true = reactivar"),
    }),
  }
);

export const updateScreeningSeatsTool = tool(
  async (args, runtime: ToolRuntime<unknown, AgentContext>) => {
    console.log(`[⑥ tool] update_screening_seats args: ${JSON.stringify(args)} por ${runtime.context?.user.email}`);
    if (!isAdmin(runtime.context)) return FORBIDDEN;
    const { id } = args;
    const { occupy = [], release = [] } = withoutNulls(args);
    if (!isValidObjectId(id)) return "El id no es valido.";
    if (occupy.length === 0 && release.length === 0) return "No se indico ningun asiento para ocupar o liberar.";

    const screening = await screeningsService.findScreeningById(id);
    if (!screening) return "No existe una funcion con ese id.";

    // Se avisa en vez de fallar en silencio: el modelo le cuenta al usuario que asientos ya estaban asi.
    const current = new Set(screening.occupiedSeats);
    const alreadyOccupied = occupy.filter((seat) => current.has(seat));
    const alreadyFree = release.filter((seat) => !current.has(seat));
    occupy.forEach((seat) => current.add(seat));
    release.forEach((seat) => current.delete(seat));

    try {
      // Mismo service que PATCH /api/screenings/:id: valida que los asientos esten dentro de la sala.
      const updated = await screeningsService.updateScreening(id, { occupiedSeats: [...current] });
      if (!updated) return "No existe una funcion con ese id.";
      console.log(`[⑥ tool] update_screening_seats → ${updated.availableSeats} libres`);
      return JSON.stringify({
        ...toSummary(updated),
        occupied: occupy.filter((seat) => !alreadyOccupied.includes(seat)),
        released: release.filter((seat) => !alreadyFree.includes(seat)),
        alreadyOccupied,
        alreadyFree,
      });
    } catch (error) {
      if (error instanceof ScreeningValidationError) return `No se pudo: ${error.message}`;
      throw error;
    }
  },
  {
    name: "update_screening_seats",
    description:
      "Solo administradores. Marca asientos de una funcion como ocupados (occupy) o los vuelve a dejar libres " +
      "(release), por ejemplo entradas vendidas o devueltas en boleteria. Los asientos son fila + numero (ej: 'C7'). " +
      "Usala SOLO si el usuario lo pide explicitamente; busca antes la funcion con list_screenings.",
    schema: z.object({
      id: z.string().describe("El id de la funcion (obtenido con list_screenings)"),
      occupy: z.array(seatSchema).max(50).nullish().describe("Asientos a marcar como ocupados, ej: ['C7', 'C8']"),
      release: z.array(seatSchema).max(50).nullish().describe("Asientos a dejar libres, ej: ['A1']"),
    }),
  }
);
