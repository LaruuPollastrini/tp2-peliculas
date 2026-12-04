// Capa de servicio de funciones: logica de negocio y acceso a datos. No sabe nada de HTTP.
// Los ids llegan ya validados por quien llama.
import { QueryFilter, Types } from "mongoose";
import Screening, { IScreeningDocument } from "../models/Screening.js";
import Movie from "../models/Movie.js";
import { seatsOutsideGrid } from "../lib/seats.js";
import { CreateScreeningInput, ListScreeningsInput, UpdateScreeningInput } from "../schemas/screening.schema.js";
import { Paginated } from "../types/pagination.types.js";
import { buildPaginationMeta } from "../lib/pagination.js";

// Error de negocio que el controller traduce a 400 (ej: la pelicula no existe, asientos fuera de la sala).
export class ScreeningValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ScreeningValidationError";
  }
}

// Campos de la pelicula que se devuelven junto con cada funcion.
const MOVIE_FIELDS = "title director genre durationMin rating posterUrl active";

export async function listScreenings(input: ListScreeningsInput): Promise<Paginated<IScreeningDocument>> {
  const { page, limit, movie, format, from, sortOrder, status } = input;
  const filter: QueryFilter<IScreeningDocument> = {};

  if (status === "active") {
    filter.active = { $ne: false };
    // Vista publica: tampoco se muestran funciones de peliculas dadas de baja o eliminadas.
    const activeMovieIds = (await Movie.find({ active: { $ne: false } }).distinct("_id")) as Types.ObjectId[];
    const ids = movie ? activeMovieIds.filter((id) => id.toString() === movie) : activeMovieIds;
    filter.movie = { $in: ids };
  } else {
    if (status === "inactive") filter.active = false;
    if (movie) filter.movie = new Types.ObjectId(movie);
  }
  if (format) filter.format = format;
  if (from) filter.startsAt = { $gte: from };

  const [data, total] = await Promise.all([
    Screening.find(filter)
      // _id como desempate para que la paginacion sea estable.
      .sort({ startsAt: sortOrder === "asc" ? 1 : -1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("movie", MOVIE_FIELDS),
    Screening.countDocuments(filter),
  ]);

  return { data, meta: buildPaginationMeta(total, page, limit) };
}

export function findScreeningById(id: string): Promise<IScreeningDocument | null> {
  return Screening.findById(id).populate("movie", MOVIE_FIELDS);
}

async function assertMovieExists(movieId: string): Promise<void> {
  if (!(await Movie.exists({ _id: movieId }))) {
    throw new ScreeningValidationError("La pelicula elegida no existe");
  }
}

export async function createScreening(input: CreateScreeningInput): Promise<IScreeningDocument> {
  await assertMovieExists(input.movie);
  const created = await Screening.create({ ...input, movie: new Types.ObjectId(input.movie) });
  return (await findScreeningById(created._id.toString()))!;
}

export async function updateScreening(id: string, input: UpdateScreeningInput): Promise<IScreeningDocument | null> {
  const screening = await Screening.findById(id);
  if (!screening) return null;

  if (input.movie) await assertMovieExists(input.movie);

  // Mover una funcion al pasado la sacaria de la cartelera. Si no se cambia el horario (ej: se edita
  // el precio de una funcion que ya paso), no se valida.
  if (input.startsAt && input.startsAt.getTime() !== screening.startsAt.getTime() && input.startsAt.getTime() <= Date.now()) {
    throw new ScreeningValidationError("La funcion tiene que ser en una fecha y hora futura");
  }

  // Los asientos ocupados tienen que entrar en la sala resultante (por si se achica la grilla).
  const rows = input.rows ?? screening.rows;
  const seatsPerRow = input.seatsPerRow ?? screening.seatsPerRow;
  const occupied = input.occupiedSeats ?? screening.occupiedSeats;
  const outside = seatsOutsideGrid(occupied, rows, seatsPerRow);
  if (outside.length > 0) {
    throw new ScreeningValidationError(`Asientos fuera de la sala: ${outside.join(", ")}`);
  }

  const { movie, ...rest } = input;
  screening.set(rest);
  if (movie) screening.movie = new Types.ObjectId(movie);
  await screening.save();
  return findScreeningById(id);
}

// Baja logica: queda en la base pero deja de verse en la cartelera.
export function deactivateScreening(id: string): Promise<IScreeningDocument | null> {
  return Screening.findByIdAndUpdate(id, { active: false }, { new: true }).populate("movie", MOVIE_FIELDS);
}

// Baja fisica: se borra de la base.
export function deleteScreening(id: string): Promise<IScreeningDocument | null> {
  return Screening.findByIdAndDelete(id);
}
