import type { Genre } from "../lib/genres";

// Misma forma que IMovie en el backend (backend/src/models/Movie.ts). El JSON no trae tipos: los declaramos a mano.
// Las fechas llegan como string ISO.
export interface Movie {
  _id: string;
  title: string;
  director: string;
  genre: Genre;
  synopsis?: string;
  durationMin: number;
  rating: number;
  releaseDate: string;
  watched: boolean;
  posterUrl?: string | null; // URL del poster en el almacenamiento externo (null = sin poster)
  active?: boolean; // baja logica: false = desactivada (las viejas pueden no tener el campo)
  owner: string;
  ownerName: string;
  createdAt: string;
  updatedAt: string;
}

// Filtro de baja logica del panel admin: activas, dadas de baja o todas.
export type MovieStatus = "active" | "inactive" | "all";

// Envelope de los listados paginados del backend: { data, meta }.
export interface Paginated<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number; hasPrevPage: boolean; hasNextPage: boolean };
}

// Query string de GET /api/movies. Los campos vacios no se mandan.
export interface MovieQuery {
  page?: number;
  limit?: number;
  search?: string;
  genre?: Genre;
  watched?: "true" | "false";
  status?: MovieStatus; // solo lo usa el panel admin
  sortBy?: "createdAt" | "title" | "releaseDate" | "rating" | "durationMin";
  sortOrder?: "asc" | "desc";
}
