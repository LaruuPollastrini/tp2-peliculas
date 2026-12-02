// Hook compartido por el catalogo y el panel admin:
// lee page/limit/search/genre/watched/sort/status de la URL y los convierte en la query del backend.
// Todo vive en la URL: F5, "atras" o un link compartido muestran exactamente la misma pagina.
import { useSearchParams } from "react-router";
import type { FiltersValue } from "../components/MovieFilters";
import type { MovieQuery } from "../types/movie";
import { GENRES } from "./genres";

const SORT_FIELDS = ["createdAt", "title", "releaseDate", "rating", "durationMin"] as const;

// Opciones del selector "Mostrar N por página". Todas <= 50, el maximo que acepta el backend.
export const LIMIT_OPTIONS = [6, 12, 24, 48] as const;

export const useMovieListParams = (defaultLimit = 12) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters: FiltersValue = {
    search: searchParams.get("search") ?? "",
    genre: searchParams.get("genre") ?? "",
    watched: searchParams.get("watched") ?? "",
    sort: searchParams.get("sort") ?? "createdAt:desc",
    status: searchParams.get("status") ?? "",
  };
  const page = Math.max(1, Math.floor(Number(searchParams.get("page"))) || 1);
  // Solo se acepta un limite de la lista: si alguien escribe ?limit=1000 se usa el por defecto (y no da 400).
  const urlLimit = Number(searchParams.get("limit"));
  const limit = LIMIT_OPTIONS.find((option) => option === urlLimit) ?? defaultLimit;

  // Solo se mandan valores validos: si alguien edita la URL a mano, se ignoran en vez de dar 400.
  const [sortBy, sortOrder] = filters.sort.split(":");
  const query: MovieQuery = {
    page,
    limit,
    search: filters.search || undefined,
    genre: GENRES.find((g) => g === filters.genre),
    watched: filters.watched === "true" || filters.watched === "false" ? filters.watched : undefined,
    sortBy: SORT_FIELDS.find((f) => f === sortBy),
    sortOrder: sortOrder === "asc" || sortOrder === "desc" ? sortOrder : undefined,
    // Sin status el backend devuelve las activas. Para un user el backend lo ignora igual.
    status: filters.status === "inactive" || filters.status === "all" ? filters.status : undefined,
  };

  // Al cambiar un filtro se vuelve a la pagina 1 (se conserva la cantidad por pagina).
  const setFilters = (next: FiltersValue) => {
    const params = new URLSearchParams();
    if (next.search) params.set("search", next.search);
    if (next.genre) params.set("genre", next.genre);
    if (next.watched) params.set("watched", next.watched);
    if (next.sort && next.sort !== "createdAt:desc") params.set("sort", next.sort);
    if (next.status) params.set("status", next.status);
    if (limit !== defaultLimit) params.set("limit", String(limit));
    setSearchParams(params);
  };

  // replace: corregir una pagina invalida no deja una entrada de mas en el historial.
  const setPage = (nextPage: number, options?: { replace?: boolean }) => {
    const params = new URLSearchParams(searchParams);
    if (nextPage <= 1) params.delete("page");
    else params.set("page", String(nextPage));
    setSearchParams(params, options);
  };

  // Al cambiar la cantidad por pagina se vuelve a la 1: la pagina actual podria no existir mas.
  const setLimit = (nextLimit: number) => {
    const params = new URLSearchParams(searchParams);
    params.delete("page");
    if (nextLimit === defaultLimit) params.delete("limit");
    else params.set("limit", String(nextLimit));
    setSearchParams(params);
  };

  return { filters, query, page, limit, setFilters, setPage, setLimit };
};
