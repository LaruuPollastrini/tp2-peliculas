// Datos de ejemplo para los dos modelos: Peliculas (Lara Pollastrini) y Funciones (Nacho Abranchuk).
//
// Uso:  npm run seed
//
// No borra nada: la base es la misma en local y en produccion.
//   - Peliculas: se crean solo las que no existen (se buscan por titulo).
//   - Funciones: a cada pelicula de ejemplo sin funciones futuras se le crean 3 en los proximos dias.
// Se puede correr varias veces sin duplicar datos.
import "dotenv/config";
import mongoose from "mongoose";
import { connectMongoDB, disconnectMongoDB } from "../src/config/db.js";
import Movie, { type Genre } from "../src/models/Movie.js";
import Screening, { type Format } from "../src/models/Screening.js";
import { rowLetter } from "../src/lib/seats.js";

interface SampleMovie {
  title: string;
  director: string;
  genre: Genre;
  synopsis: string;
  durationMin: number;
  rating: number;
  releaseDate: string; // AAAA-MM-DD
  watched: boolean;
}

const MOVIES: SampleMovie[] = [
  {
    title: "El secreto de sus ojos",
    director: "Juan José Campanella",
    genre: "drama",
    synopsis: "Un empleado judicial retirado vuelve sobre un crimen de los años setenta que nunca pudo cerrar.",
    durationMin: 129,
    rating: 8.2,
    releaseDate: "2009-08-13",
    watched: true,
  },
  {
    title: "Relatos salvajes",
    director: "Damián Szifron",
    genre: "comedia",
    synopsis: "Seis historias independientes de personas comunes que pierden el control.",
    durationMin: 122,
    rating: 8.1,
    releaseDate: "2014-08-21",
    watched: true,
  },
  {
    title: "Nueve reinas",
    director: "Fabián Bielinsky",
    genre: "suspenso",
    synopsis: "Dos estafadores se cruzan con la oportunidad de vender una falsificación de estampillas valiosas.",
    durationMin: 114,
    rating: 7.9,
    releaseDate: "2000-08-31",
    watched: false,
  },
  {
    title: "Argentina, 1985",
    director: "Santiago Mitre",
    genre: "drama",
    synopsis: "El fiscal Julio Strassera y su equipo preparan el Juicio a las Juntas.",
    durationMin: 140,
    rating: 7.7,
    releaseDate: "2022-09-29",
    watched: false,
  },
  {
    title: "Interstellar",
    director: "Christopher Nolan",
    genre: "ciencia-ficcion",
    synopsis: "Un grupo de exploradores atraviesa un agujero de gusano en busca de un nuevo hogar para la humanidad.",
    durationMin: 169,
    rating: 8.7,
    releaseDate: "2014-11-06",
    watched: true,
  },
  {
    title: "El viaje de Chihiro",
    director: "Hayao Miyazaki",
    genre: "animacion",
    synopsis: "Una nena queda atrapada en un mundo de espíritus y tiene que trabajar en una casa de baños para salvar a sus padres.",
    durationMin: 125,
    rating: 8.6,
    releaseDate: "2001-07-20",
    watched: false,
  },
  {
    title: "Mad Max: Furia en el camino",
    director: "George Miller",
    genre: "accion",
    synopsis: "En un desierto postapocalíptico, una guerrera huye de un tirano junto a un grupo de prisioneras.",
    durationMin: 120,
    rating: 8.1,
    releaseDate: "2015-05-14",
    watched: false,
  },
  {
    title: "Huye",
    director: "Jordan Peele",
    genre: "terror",
    synopsis: "Un fotógrafo visita a la familia de su novia y descubre que algo muy extraño pasa en esa casa.",
    durationMin: 104,
    rating: 7.8,
    releaseDate: "2017-05-18",
    watched: true,
  },
  {
    title: "Antes del amanecer",
    director: "Richard Linklater",
    genre: "romance",
    synopsis: "Dos jóvenes que se conocen en un tren pasan una sola noche recorriendo Viena.",
    durationMin: 101,
    rating: 8.1,
    releaseDate: "1995-01-27",
    watched: false,
  },
  {
    title: "Indiana Jones y los cazadores del arca perdida",
    director: "Steven Spielberg",
    genre: "aventura",
    synopsis: "Un arqueólogo compite contra el tiempo para encontrar el Arca de la Alianza.",
    durationMin: 115,
    rating: 8.4,
    releaseDate: "1981-06-12",
    watched: true,
  },
];

// Funciones de ejemplo: horarios en hora de Argentina (UTC-3).
const ROOMS = ["Sala 1", "Sala 2", "Sala 3", "Sala 4"];
const TIMES = ["17:30", "20:00", "22:45"];
const FORMAT_CYCLE: Format[] = ["2D", "3D", "2D", "IMAX"];
const PRICES: Record<Format, number> = { "2D": 7500, "3D": 9000, IMAX: 12500 };

const dateAt = (daysFromToday: number, time: string) => {
  const day = new Date(Date.now() + daysFromToday * 24 * 60 * 60 * 1000);
  const ymd = day.toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }); // AAAA-MM-DD
  return new Date(`${ymd}T${time}:00-03:00`);
};

// Asientos ocupados "al azar" pero repetibles: siempre los mismos para la misma semilla.
const occupiedFor = (seed: number, rows: number, seatsPerRow: number) => {
  const seats = new Set<string>();
  const amount = 6 + (seed % 15);
  let value = seed * 7919 + 13;
  while (seats.size < amount) {
    value = (value * 48271) % 2147483647;
    const row = value % rows;
    const seat = (Math.floor(value / rows) % seatsPerRow) + 1;
    seats.add(`${rowLetter(row)}${seat}`);
  }
  return [...seats];
};

const run = async () => {
  await connectMongoDB();

  // Las peliculas se cargan a nombre del primer admin (como si las hubiera cargado desde el panel).
  const admin = await mongoose.connection.db!.collection("user").findOne({ role: "admin" });
  const owner = admin ? String(admin._id) : "seed";
  const ownerName = admin?.name ?? "Datos de ejemplo";

  let createdMovies = 0;
  let createdScreenings = 0;

  for (const [index, sample] of MOVIES.entries()) {
    let movie = await Movie.findOne({ title: sample.title });
    if (!movie) {
      movie = await Movie.create({
        ...sample,
        releaseDate: new Date(`${sample.releaseDate}T00:00:00Z`), // 00:00 UTC, igual que el formulario
        active: true,
        owner,
        ownerName,
      });
      createdMovies++;
    }

    const upcoming = await Screening.countDocuments({ movie: movie._id, startsAt: { $gte: new Date() } });
    if (upcoming > 0) continue;

    for (let n = 0; n < 3; n++) {
      const format = FORMAT_CYCLE[(index + n) % FORMAT_CYCLE.length];
      const rows = format === "IMAX" ? 12 : 8 + (index % 3);
      const seatsPerRow = format === "IMAX" ? 18 : 12;
      await Screening.create({
        movie: movie._id,
        room: format === "IMAX" ? "Sala IMAX" : ROOMS[(index + n) % ROOMS.length],
        startsAt: dateAt(1 + ((index + n * 2) % 7), TIMES[(index + n) % TIMES.length]),
        price: PRICES[format],
        format,
        subtitled: (index + n) % 2 === 0,
        rows,
        seatsPerRow,
        occupiedSeats: occupiedFor(index * 3 + n + 1, rows, seatsPerRow),
        active: true,
      });
      createdScreenings++;
    }
  }

  console.log(`Películas nuevas: ${createdMovies} (de ${MOVIES.length} de ejemplo)`);
  console.log(`Funciones nuevas: ${createdScreenings}`);
};

try {
  await run();
} catch (error) {
  console.error("No se pudieron cargar los datos de ejemplo:", error);
  process.exitCode = 1;
} finally {
  await disconnectMongoDB();
}
