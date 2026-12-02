// Especificacion Swagger 2.0 de la API (opcional "API documentada con Swagger 2.0").
// Se arma juntando los paths y definitions de cada modulo (*.docs.ts): cada modelo documenta lo suyo.
// La sirve docs.routes.ts en /api/docs (interfaz) y /api/docs/swagger.json (especificacion).
import type { DocsModule } from "./common.js";
import { moviesDocs } from "./movies.docs.js";
import { screeningsDocs } from "./screenings.docs.js";
import { agentDocs } from "./agent.docs.js";
import { uploadsDocs } from "./uploads.docs.js";
import { authDocs } from "./auth.docs.js";

// El orden define el orden de las secciones en /api/docs.
const modules: DocsModule[] = [moviesDocs, screeningsDocs, uploadsDocs, agentDocs, ...authDocs];

// Seguridad: Better Auth usa una cookie de sesion. Swagger 2.0 no tiene "in: cookie", asi que se declara
// como header Cookie. Desde esta misma pagina no hace falta completarlo: el navegador manda la cookie solo.
const securityDefinitions = {
  sessionCookie: {
    type: "apiKey",
    in: "header",
    name: "Cookie",
    description:
      "Cookie de sesion de Better Auth (better-auth.session_token). Si iniciaste sesion en la app en este mismo " +
      "navegador, \"Try it out\" ya la envia: no hace falta completar nada.",
  },
};

const sharedDefinitions = {
  Error: {
    type: "object",
    properties: {
      success: { type: "boolean", example: false },
      error: { type: "object", properties: { message: { type: "string", example: "Funcion no encontrada" } } },
    },
  },
  ValidationError: {
    type: "object",
    properties: {
      success: { type: "boolean", example: false },
      error: {
        type: "object",
        properties: {
          message: { type: "string", example: "Los datos enviados no son validos" },
          details: {
            type: "object",
            description: "Errores por campo",
            additionalProperties: { type: "array", items: { type: "string" } },
            example: { price: ["El precio no puede ser negativo"] },
          },
        },
      },
    },
  },
  PaginationMeta: {
    type: "object",
    properties: {
      total: { type: "integer", example: 32 },
      page: { type: "integer", example: 1 },
      limit: { type: "integer", example: 12 },
      totalPages: { type: "integer", example: 3 },
      hasPrevPage: { type: "boolean", example: false },
      hasNextPage: { type: "boolean", example: true },
    },
  },
};

export function buildSwaggerSpec() {
  return {
    swagger: "2.0",
    info: {
      title: "API Películas y Funciones",
      version: "1.0.0",
      description:
        "API REST del TP Final de Metodologías y Desarrollos Web (UAI 2026).\n\n" +
        "- Lectura pública; alta, modificación y bajas solo con rol **admin**.\n" +
        "- `DELETE` hace baja lógica por defecto y baja física con `?hard=true`.\n" +
        "- Errores con el formato `{ success: false, error: { message, details? } }` " +
        "(los endpoints de Better Auth usan `{ code, message }`).\n" +
        "- Fuera de `/api` hay un único endpoint: `GET /health`, que devuelve el estado del servidor.",
    },
    // Sin host ni schemes: Swagger UI usa el mismo servidor desde el que se abre la pagina
    // (localhost en desarrollo, Render en produccion).
    basePath: "/api",
    consumes: ["application/json"],
    produces: ["application/json"],
    securityDefinitions,
    tags: modules.map((m) => m.tag),
    paths: Object.assign({}, ...modules.map((m) => m.paths)),
    definitions: Object.assign({}, sharedDefinitions, ...modules.map((m) => m.definitions)),
  };
}
