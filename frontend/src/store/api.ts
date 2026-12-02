// RTK Query: estado del SERVIDOR (peliculas). Cada endpoint genera un hook con cache incluida.
import { createApi, type BaseQueryFn } from "@reduxjs/toolkit/query/react";
import type { AxiosRequestConfig } from "axios";
import { api as http, getErrorMessage } from "../lib/api";
import type { MovieFormValues } from "../schemas/movie.schema";
import type { Movie, MovieQuery, Paginated } from "../types/movie";
import type { Screening, ScreeningQuery } from "../types/screening";
import { toIso } from "../lib/seats";
import type { ScreeningFormValues } from "../schemas/screening.schema";

// Usa la misma instancia de axios. El error se guarda ya como string, listo para mostrar.
const axiosBaseQuery: BaseQueryFn<AxiosRequestConfig, unknown, string> = async (config) => {
  try {
    const { data } = await http.request(config);
    return { data };
  } catch (err) {
    return { error: getErrorMessage(err) };
  }
};

// Saca los filtros vacios para no mandar "?search=&genre=" al backend.
const cleanParams = (query: MovieQuery | ScreeningQuery) =>
  Object.fromEntries(Object.entries(query).filter(([, value]) => value !== undefined && value !== ""));

export const moviesApi = createApi({
  reducerPath: "moviesApi",
  baseQuery: axiosBaseQuery,
  // Las queries "proveen" el tag y las mutations lo "invalidan" -> RTK Query vuelve a pedir solo.
  tagTypes: ["Movies", "Screenings"],
  endpoints: (build) => ({
    // ---- /api/movies: catalogo publico (lectura) + ABM solo admin ----
    getMovies: build.query<Paginated<Movie>, MovieQuery>({
      query: (query) => ({ url: "/movies", params: cleanParams(query) }),
      providesTags: ["Movies"],
    }),
    getMovieById: build.query<Movie, string>({
      query: (id) => ({ url: `/movies/${id}` }),
      providesTags: ["Movies"],
    }),
    createMovie: build.mutation<Movie, MovieFormValues>({
      query: (data) => ({ url: "/movies", method: "POST", data }),
      invalidatesTags: ["Movies", "Screenings"],
    }),
    updateMovie: build.mutation<Movie, { id: string; values: MovieFormValues }>({
      query: ({ id, values }) => ({ url: `/movies/${id}`, method: "PUT", data: values }),
      invalidatesTags: ["Movies", "Screenings"],
    }),
    // hard: false -> baja logica (active: false). hard: true -> baja fisica (se borra de la base).
    deleteMovie: build.mutation<Movie | void, { id: string; hard: boolean }>({
      query: ({ id, hard }) => ({ url: `/movies/${id}`, method: "DELETE", params: hard ? { hard: "true" } : {} }),
      invalidatesTags: ["Movies", "Screenings"],
    }),
    // Reactivar una pelicula dada de baja logica.
    setMovieActive: build.mutation<Movie, { id: string; active: boolean }>({
      query: ({ id, active }) => ({ url: `/movies/${id}`, method: "PATCH", data: { active } }),
      invalidatesTags: ["Movies", "Screenings"],
    }),

    // ---- /api/screenings: modelo Funciones (cartelera publica + ABM solo admin) ----
    getScreenings: build.query<Paginated<Screening>, ScreeningQuery>({
      query: (query) => ({ url: "/screenings", params: cleanParams(query) }),
      providesTags: ["Screenings"],
    }),
    getScreeningById: build.query<Screening, string>({
      query: (id) => ({ url: `/screenings/${id}` }),
      providesTags: ["Screenings"],
    }),
    // El formulario trabaja con hora local; al backend se manda en ISO (con zona horaria).
    createScreening: build.mutation<Screening, ScreeningFormValues>({
      query: (values) => ({ url: "/screenings", method: "POST", data: { ...values, startsAt: toIso(values.startsAt) } }),
      invalidatesTags: ["Screenings"],
    }),
    updateScreening: build.mutation<Screening, { id: string; values: ScreeningFormValues }>({
      query: ({ id, values }) => ({
        url: `/screenings/${id}`,
        method: "PATCH",
        data: { ...values, startsAt: toIso(values.startsAt) },
      }),
      invalidatesTags: ["Screenings"],
    }),
    // Mapa de asientos: el admin marca cuales estan ocupados.
    setScreeningSeats: build.mutation<Screening, { id: string; occupiedSeats: string[] }>({
      query: ({ id, occupiedSeats }) => ({ url: `/screenings/${id}`, method: "PATCH", data: { occupiedSeats } }),
      invalidatesTags: ["Screenings"],
    }),
    setScreeningActive: build.mutation<Screening, { id: string; active: boolean }>({
      query: ({ id, active }) => ({ url: `/screenings/${id}`, method: "PATCH", data: { active } }),
      invalidatesTags: ["Screenings"],
    }),
    // hard: false -> baja logica. hard: true -> baja fisica.
    deleteScreening: build.mutation<Screening | void, { id: string; hard: boolean }>({
      query: ({ id, hard }) => ({ url: `/screenings/${id}`, method: "DELETE", params: hard ? { hard: "true" } : {} }),
      invalidatesTags: ["Screenings"],
    }),
  }),
});

export const {
  useGetMoviesQuery,
  useGetMovieByIdQuery,
  useCreateMovieMutation,
  useUpdateMovieMutation,
  useDeleteMovieMutation,
  useSetMovieActiveMutation,
  useGetScreeningsQuery,
  useGetScreeningByIdQuery,
  useCreateScreeningMutation,
  useUpdateScreeningMutation,
  useSetScreeningSeatsMutation,
  useSetScreeningActiveMutation,
  useDeleteScreeningMutation,
} = moviesApi;
