// Documentacion Swagger 2.0 de /api/movies (modelo Peliculas, Lara Pollastrini).
// Refleja movies.routes.ts, movie.schema.ts y movies.controller.ts: si cambia uno, actualizar aca.
import type { DocsModule } from "./common.js";
import { errorResponses, hardParam, idParam, limitParam, pageParam, statusParam, withSession } from "./common.js";

const TAG = "Películas";

const GENRES = [
  "accion",
  "aventura",
  "animacion",
  "comedia",
  "drama",
  "terror",
  "ciencia-ficcion",
  "suspenso",
  "romance",
  "documental",
];

const movieFields = {
  title: { type: "string", maxLength: 120, example: "Interstellar" },
  director: { type: "string", maxLength: 80, example: "Christopher Nolan" },
  genre: { type: "string", enum: GENRES, example: "ciencia-ficcion" },
  synopsis: { type: "string", maxLength: 1000, example: "Un grupo de exploradores atraviesa un agujero de gusano." },
  durationMin: { type: "integer", minimum: 1, maximum: 600, example: 169 },
  rating: { type: "number", minimum: 0, maximum: 10, example: 8.7 },
  releaseDate: { type: "string", format: "date", example: "2014-11-06", description: "Acepta AAAA-MM-DD o un ISO completo" },
  watched: { type: "boolean", example: true },
  posterUrl: {
    type: "string",
    example: "https://uswupszqvinhqtowkjqx.supabase.co/storage/v1/object/public/posters/posters/9b1d.jpg",
    description: "URL devuelta por POST /uploads/poster (null = sin poster). Solo se aceptan URLs del bucket propio",
  },
};

const definitions = {
  Movie: {
    type: "object",
    properties: {
      _id: { type: "string", example: "6b0f70516ab0fe5aaa73c936" },
      ...movieFields,
      releaseDate: { type: "string", format: "date-time", example: "2014-11-06T00:00:00.000Z" },
      active: { type: "boolean", example: true, description: "false = dada de baja (baja logica)" },
      owner: { type: "string", description: "Id del usuario que la cargo" },
      ownerName: { type: "string", example: "Admin" },
      createdAt: { type: "string", format: "date-time" },
      updatedAt: { type: "string", format: "date-time" },
    },
  },
  MovieInput: {
    type: "object",
    required: ["title", "director", "genre", "durationMin", "rating", "releaseDate"],
    properties: movieFields,
  },
  MovieUpdate: {
    type: "object",
    description: "Todos los campos son opcionales (al menos uno). { active: true } reactiva una pelicula dada de baja",
    properties: { ...movieFields, active: { type: "boolean", example: true } },
  },
  PaginatedMovies: {
    type: "object",
    properties: {
      data: { type: "array", items: { $ref: "#/definitions/Movie" } },
      meta: { $ref: "#/definitions/PaginationMeta" },
    },
  },
};

const updateOperation = (method: "PUT" | "PATCH") => ({
  tags: [TAG],
  summary: method === "PUT" ? "Modificar una pelicula" : "Modificar parcialmente (o reactivar)",
  description: "Solo admin." + (method === "PATCH" ? ' Ejemplo: { "active": true } reactiva una pelicula dada de baja.' : ""),
  security: withSession,
  parameters: [idParam, { name: "body", in: "body", required: true, schema: { $ref: "#/definitions/MovieUpdate" } }],
  responses: {
    200: { description: "Pelicula modificada", schema: { $ref: "#/definitions/Movie" } },
    ...errorResponses,
  },
});

const paths = {
  "/movies": {
    get: {
      tags: [TAG],
      summary: "Listar peliculas (catalogo)",
      description: "Publico. Solo peliculas activas; un admin puede pedir status=inactive o all.",
      parameters: [
        pageParam,
        limitParam(50, 12),
        {
          name: "sortBy",
          in: "query",
          type: "string",
          enum: ["createdAt", "title", "releaseDate", "rating", "durationMin"],
          default: "createdAt",
        },
        { name: "sortOrder", in: "query", type: "string", enum: ["asc", "desc"], default: "desc" },
        { name: "search", in: "query", type: "string", description: "Texto a buscar en el titulo o el director" },
        { name: "genre", in: "query", type: "string", enum: GENRES },
        { name: "watched", in: "query", type: "string", enum: ["true", "false"], description: "Solo vistas o sin ver" },
        statusParam,
      ],
      responses: {
        200: { description: "Pagina de peliculas", schema: { $ref: "#/definitions/PaginatedMovies" } },
        400: errorResponses[400],
      },
    },
    post: {
      tags: [TAG],
      summary: "Crear una pelicula",
      description:
        "Solo admin. Queda cargada a nombre del admin que la crea. Para el poster: primero POST /uploads/poster " +
        "y despues mandar la URL en posterUrl.",
      security: withSession,
      parameters: [{ name: "body", in: "body", required: true, schema: { $ref: "#/definitions/MovieInput" } }],
      responses: {
        201: { description: "Pelicula creada", schema: { $ref: "#/definitions/Movie" } },
        400: errorResponses[400],
        401: errorResponses[401],
        403: errorResponses[403],
      },
    },
  },
  "/movies/{id}": {
    get: {
      tags: [TAG],
      summary: "Obtener una pelicula por id",
      description: "Publico. Una pelicula dada de baja da 404, salvo para un admin.",
      parameters: [idParam],
      responses: {
        200: { description: "La pelicula", schema: { $ref: "#/definitions/Movie" } },
        400: errorResponses[400],
        404: errorResponses[404],
      },
    },
    put: updateOperation("PUT"),
    patch: updateOperation("PATCH"),
    delete: {
      tags: [TAG],
      summary: "Eliminar una pelicula (baja logica o fisica)",
      description:
        "Solo admin. Sin parametros: baja logica (200; deja de verse en el catalogo y sus funciones salen de la cartelera). " +
        "Con ?hard=true: baja fisica (204), que tambien borra el poster del almacenamiento externo.",
      security: withSession,
      parameters: [idParam, hardParam],
      responses: {
        200: { description: "Baja logica: la pelicula con active=false", schema: { $ref: "#/definitions/Movie" } },
        204: { description: "Baja fisica: el documento se borro" },
        ...errorResponses,
      },
    },
  },
};

export const moviesDocs: DocsModule = {
  tag: { name: TAG, description: "Modelo Películas (Lara Pollastrini): catálogo con bajas lógica y física" },
  paths,
  definitions,
};
