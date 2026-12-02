// Capa de servicio: logica de negocio y acceso a datos de peliculas. No sabe nada de HTTP (req/res).
// Los ids llegan ya validados (isValidObjectId) por quien llama.
import { QueryFilter } from "mongoose";
import Movie, { IMovieDocument } from "../models/Movie.js";
import { escapeRegex } from "../lib/escape-regex.js";
import { deleteImageByUrl } from "../lib/storage.js";
import { CreateMovieInput, ListMoviesInput, UpdateMovieInput } from "../schemas/movie.schema.js";
import { Paginated } from "../types/pagination.types.js";
import { buildPaginationMeta } from "../lib/pagination.js";

// El filtro se arma campo por campo desde input ya validado por Zod: nunca se pasa el input crudo
// a Mongo (eso permitiria inyectar operadores como { "$gt": "" }).
function buildFilter({ search, genre, watched, status }: ListMoviesInput): QueryFilter<IMovieDocument> {
  const filter: QueryFilter<IMovieDocument> = {};
  // $ne: false -> tambien cuenta como activa una pelicula vieja que no tiene el campo "active".
  if (status === "active") filter.active = { $ne: false };
  if (status === "inactive") filter.active = false;
  if (genre) filter.genre = genre;
  if (watched !== undefined) filter.watched = watched;
  if (search) {
    const safe = escapeRegex(search);
    filter.$or = [
      { title: { $regex: safe, $options: "i" } },
      { director: { $regex: safe, $options: "i" } },
    ];
  }
  return filter;
}

export async function listMovies(input: ListMoviesInput): Promise<Paginated<IMovieDocument>> {
  const { page, limit, sortBy, sortOrder } = input;
  const filter = buildFilter(input);

  const [data, total] = await Promise.all([
    Movie.find(filter)
      // _id como desempate: sin el, la paginacion puede repetir o saltear peliculas con el mismo valor.
      .sort({ [sortBy]: sortOrder === "asc" ? 1 : -1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Movie.countDocuments(filter),
  ]);

  return { data, meta: buildPaginationMeta(total, page, limit) };
}

export function findMovieById(id: string): Promise<IMovieDocument | null> {
  return Movie.findById(id);
}

export function createMovie(input: CreateMovieInput, owner: { id: string; name: string }): Promise<IMovieDocument> {
  return Movie.create({ ...input, owner: owner.id, ownerName: owner.name });
}

export async function updateMovie(id: string, input: UpdateMovieInput): Promise<IMovieDocument | null> {
  const previous = await Movie.findById(id).select("posterUrl");
  if (!previous) return null;

  const updated = await Movie.findByIdAndUpdate(id, input, { new: true, runValidators: true });

  // Si se cambio o se quito el poster, el anterior ya no lo usa nadie: se borra del bucket.
  if (input.posterUrl !== undefined && previous.posterUrl && previous.posterUrl !== input.posterUrl) {
    await deleteImageByUrl(previous.posterUrl);
  }
  return updated;
}

// Baja logica: la pelicula queda en la base pero deja de verse en la vista publica.
export function deactivateMovie(id: string): Promise<IMovieDocument | null> {
  return Movie.findByIdAndUpdate(id, { active: false }, { new: true });
}

// Baja fisica: se borra de la base y no se puede recuperar.
// Tambien se borra su poster del bucket (en la baja logica no: la pelicula se puede reactivar).
export async function deleteMovie(id: string): Promise<IMovieDocument | null> {
  const deleted = await Movie.findByIdAndDelete(id);
  if (deleted) await deleteImageByUrl(deleted.posterUrl);
  return deleted;
}
