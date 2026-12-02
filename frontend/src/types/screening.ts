import type { Genre } from "../lib/genres";

export const FORMATS = ["2D", "3D", "IMAX"] as const;
export type Format = (typeof FORMATS)[number];

// La pelicula llega "populada" (con sus datos) desde el backend. Puede ser null si se elimino.
export interface ScreeningMovie {
  _id: string;
  title: string;
  director: string;
  genre: Genre;
  durationMin: number;
  rating: number;
  posterUrl?: string | null;
  active?: boolean;
}

// Misma forma que IScreening en el backend (backend/src/models/Screening.ts). Fechas como string ISO.
export interface Screening {
  _id: string;
  movie: ScreeningMovie | null;
  room: string;
  startsAt: string;
  price: number;
  format: Format;
  subtitled: boolean;
  rows: number;
  seatsPerRow: number;
  occupiedSeats: string[];
  active?: boolean;
  availableSeats: number; // lo calcula el backend
}

// Query string de GET /api/screenings. Los campos vacios no se mandan.
export interface ScreeningQuery {
  page?: number;
  limit?: number;
  movie?: string;
  format?: Format;
  from?: string; // ISO
  sortOrder?: "asc" | "desc";
  status?: "active" | "inactive" | "all"; // solo panel admin
}
