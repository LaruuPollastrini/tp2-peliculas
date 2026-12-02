// Piezas compartidas por los modulos de documentacion (*.docs.ts): tipos, parametros y respuestas de error.
// Van en un archivo aparte (y no en swagger.ts) para evitar imports circulares.

// Forma minima de un modulo de documentacion. Swagger 2.0 es JSON libre: no hace falta tiparlo entero.
export interface DocsModule {
  tag: { name: string; description: string };
  paths: Record<string, unknown>;
  definitions: Record<string, unknown>;
}

// Con esto, los endpoints con candado piden la cookie de sesion (ver securityDefinitions en swagger.ts).
export const withSession = [{ sessionCookie: [] }];

// Respuestas de error compartidas por todos los endpoints (mismo formato que sendError / validate.ts).
export const errorResponses = {
  400: { description: "Datos invalidos (validacion de Zod o id mal formado)", schema: { $ref: "#/definitions/ValidationError" } },
  401: { description: "Sin sesion iniciada", schema: { $ref: "#/definitions/Error" } },
  403: { description: "La sesion no tiene rol admin", schema: { $ref: "#/definitions/Error" } },
  404: { description: "El recurso no existe", schema: { $ref: "#/definitions/Error" } },
};

// Parametros compartidos.
export const idParam = { name: "id", in: "path", required: true, type: "string", description: "Id de MongoDB (24 caracteres hexadecimales)" };
export const pageParam = { name: "page", in: "query", type: "integer", minimum: 1, default: 1, description: "Numero de pagina" };
export const limitParam = (max: number, def: number) => ({
  name: "limit",
  in: "query",
  type: "integer",
  minimum: 1,
  maximum: max,
  default: def,
  description: `Resultados por pagina (maximo ${max})`,
});
export const hardParam = {
  name: "hard",
  in: "query",
  type: "string",
  enum: ["true", "false"],
  default: "false",
  description: "false (por defecto) = baja logica, se puede reactivar. true = baja fisica, borra el documento",
};
export const statusParam = {
  name: "status",
  in: "query",
  type: "string",
  enum: ["active", "inactive", "all"],
  default: "active",
  description: "Baja logica. Solo un admin puede pedir inactive o all: para el resto se fuerza active",
};

