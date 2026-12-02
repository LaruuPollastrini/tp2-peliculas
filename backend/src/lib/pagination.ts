// Arma el "meta" de los listados paginados (?page=&limit=), igual para todos los modelos.
// hasPrevPage / hasNextPage le ahorran al cliente hacer la cuenta (y evitan errores de borde).
import type { PaginationMeta } from "../types/pagination.types.js";

export function buildPaginationMeta(total: number, page: number, limit: number): PaginationMeta {
  const totalPages = Math.ceil(total / limit);
  return {
    total,
    page,
    limit,
    totalPages,
    hasPrevPage: page > 1,
    hasNextPage: page < totalPages,
  };
}
