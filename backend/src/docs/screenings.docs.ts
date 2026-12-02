// Documentacion Swagger 2.0 de /api/screenings (modelo Funciones, Nacho Abranchuk).
// Refleja screenings.routes.ts, screening.schema.ts y screenings.controller.ts: si cambia uno, actualizar aca.
import type { DocsModule } from "./common.js";
import { errorResponses, hardParam, idParam, limitParam, pageParam, statusParam, withSession } from "./common.js";

const TAG = "Funciones";

const screeningFields = {
  room: { type: "string", maxLength: 40, example: "Sala 2" },
  startsAt: { type: "string", format: "date-time", example: "2026-12-20T23:30:00.000Z", description: "Fecha y hora (se guarda en UTC)" },
  price: { type: "number", minimum: 0, maximum: 1000000, example: 9000 },
  format: { type: "string", enum: ["2D", "3D", "IMAX"], example: "3D" },
  subtitled: { type: "boolean", example: true },
  rows: { type: "integer", minimum: 1, maximum: 20, example: 8, description: "Filas de la sala (A, B, C...)" },
  seatsPerRow: { type: "integer", minimum: 1, maximum: 30, example: 12 },
  occupiedSeats: {
    type: "array",
    items: { type: "string", pattern: "^[A-Z]\\d{1,2}$" },
    example: ["A1", "A4", "C5"],
    description: "Asientos ocupados (fila + numero). Tienen que estar dentro de la sala y no repetirse",
  },
};

const definitions = {
  ScreeningMovie: {
    type: "object",
    description: "Pelicula de la funcion (populada). Puede ser null si la pelicula se elimino",
    properties: {
      _id: { type: "string", example: "6b0f704f6ab0fe5aaa73c912" },
      title: { type: "string", example: "Interstellar" },
      director: { type: "string", example: "Christopher Nolan" },
      genre: { type: "string", example: "ciencia-ficcion" },
      durationMin: { type: "integer", example: 169 },
      rating: { type: "number", example: 8.7 },
      active: { type: "boolean", example: true },
    },
  },
  Screening: {
    type: "object",
    properties: {
      _id: { type: "string", example: "6b0f704f6ab0fe5aaa73c913" },
      movie: { $ref: "#/definitions/ScreeningMovie" },
      ...screeningFields,
      active: { type: "boolean", example: true, description: "false = dada de baja (baja logica)" },
      availableSeats: { type: "integer", example: 93, description: "Calculado: rows * seatsPerRow - ocupados" },
      createdAt: { type: "string", format: "date-time" },
      updatedAt: { type: "string", format: "date-time" },
    },
  },
  ScreeningInput: {
    type: "object",
    required: ["movie", "room", "startsAt", "price", "format", "rows", "seatsPerRow"],
    properties: {
      movie: { type: "string", example: "6b0f704f6ab0fe5aaa73c912", description: "Id de una pelicula existente" },
      ...screeningFields,
    },
  },
  ScreeningUpdate: {
    type: "object",
    description: "Todos los campos son opcionales (al menos uno). { active: true } reactiva una funcion dada de baja",
    properties: {
      movie: { type: "string", example: "6b0f704f6ab0fe5aaa73c912" },
      ...screeningFields,
      active: { type: "boolean", example: true },
    },
  },
  PaginatedScreenings: {
    type: "object",
    properties: {
      data: { type: "array", items: { $ref: "#/definitions/Screening" } },
      meta: { $ref: "#/definitions/PaginationMeta" },
    },
  },
};

const updateOperation = (method: "PUT" | "PATCH") => ({
  tags: [TAG],
  summary: method === "PUT" ? "Modificar una funcion" : "Modificar parcialmente (asientos, reactivar...)",
  description:
    "Solo admin. Si se cambia la sala (filas o asientos por fila), los asientos ocupados tienen que seguir entrando." +
    (method === "PATCH" ? " Ejemplos: { \"occupiedSeats\": [\"A1\"] } o { \"active\": true }." : ""),
  security: withSession,
  parameters: [idParam, { name: "body", in: "body", required: true, schema: { $ref: "#/definitions/ScreeningUpdate" } }],
  responses: {
    200: { description: "Funcion modificada", schema: { $ref: "#/definitions/Screening" } },
    ...errorResponses,
  },
});

const paths = {
  "/screenings": {
    get: {
      tags: [TAG],
      summary: "Listar funciones (cartelera)",
      description:
        "Publico. Solo funciones activas de peliculas activas, ordenadas por fecha. Un admin puede pedir status=inactive o all.",
      parameters: [
        pageParam,
        limitParam(50, 12),
        { name: "movie", in: "query", type: "string", description: "Id de la pelicula" },
        { name: "format", in: "query", type: "string", enum: ["2D", "3D", "IMAX"] },
        { name: "from", in: "query", type: "string", format: "date-time", description: "Solo funciones desde esta fecha" },
        { name: "sortOrder", in: "query", type: "string", enum: ["asc", "desc"], default: "asc" },
        statusParam,
      ],
      responses: {
        200: { description: "Pagina de funciones", schema: { $ref: "#/definitions/PaginatedScreenings" } },
        400: errorResponses[400],
      },
    },
    post: {
      tags: [TAG],
      summary: "Crear una funcion",
      description: "Solo admin. La pelicula tiene que existir y los asientos ocupados tienen que estar dentro de la sala.",
      security: withSession,
      parameters: [{ name: "body", in: "body", required: true, schema: { $ref: "#/definitions/ScreeningInput" } }],
      responses: {
        201: { description: "Funcion creada", schema: { $ref: "#/definitions/Screening" } },
        400: errorResponses[400],
        401: errorResponses[401],
        403: errorResponses[403],
      },
    },
  },
  "/screenings/{id}": {
    get: {
      tags: [TAG],
      summary: "Obtener una funcion por id",
      description: "Publico. Una funcion dada de baja (o de una pelicula dada de baja) da 404, salvo para un admin.",
      parameters: [idParam],
      responses: {
        200: { description: "La funcion, con su pelicula y asientos", schema: { $ref: "#/definitions/Screening" } },
        400: errorResponses[400],
        404: errorResponses[404],
      },
    },
    put: updateOperation("PUT"),
    patch: updateOperation("PATCH"),
    delete: {
      tags: [TAG],
      summary: "Eliminar una funcion (baja logica o fisica)",
      description: "Solo admin. Sin parametros: baja logica (200, se puede reactivar). Con ?hard=true: baja fisica (204).",
      security: withSession,
      parameters: [idParam, hardParam],
      responses: {
        200: { description: "Baja logica: la funcion con active=false", schema: { $ref: "#/definitions/Screening" } },
        204: { description: "Baja fisica: el documento se borro" },
        ...errorResponses,
      },
    },
  },
};

export const screeningsDocs: DocsModule = {
  tag: { name: TAG, description: "Modelo Funciones (Nacho Abranchuk): cartelera con mapa de asientos" },
  paths,
  definitions,
};
