export interface PaginationMeta {
  total: number; // cantidad total de resultados (con los filtros aplicados)
  page: number;
  limit: number;
  totalPages: number;
  hasPrevPage: boolean;
  hasNextPage: boolean;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}
