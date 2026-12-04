// Documentacion Swagger 2.0 de /api/agent (asistente con LangChain + Groq).
import type { DocsModule } from "./common.js";
import { errorResponses, withSession } from "./common.js";

const TAG = "Asistente";

const definitions = {
  ChatInput: {
    type: "object",
    required: ["message"],
    properties: {
      message: { type: "string", maxLength: 1000, example: "¿Qué funciones hay mañana?" },
      history: {
        type: "array",
        maxItems: 10,
        description: "Ultimos mensajes de la conversacion (memoria corta)",
        items: {
          type: "object",
          required: ["role", "content"],
          properties: {
            role: { type: "string", enum: ["user", "assistant"] },
            content: { type: "string", maxLength: 4000 },
          },
        },
      },
    },
  },
};

const paths = {
  "/agent/chat": {
    post: {
      tags: [TAG],
      summary: "Preguntarle al asistente",
      description:
        "Cualquier usuario logueado. La respuesta es un stream SSE (text/event-stream) con estos eventos:\n\n" +
        "- `tool`: { name, args } cuando el agente consulta una herramienta (peliculas, funciones, asientos)\n" +
        "- `token`: { text } cada pedazo de la respuesta\n" +
        "- `done`: fin de la respuesta\n" +
        "- `error`: { message } (por ejemplo, limite del plan gratuito de Groq)\n\n" +
        "Las herramientas de escritura (cargar y dar de baja peliculas; dar de baja o reactivar funciones y marcar " +
        "asientos) verifican el rol admin adentro de la herramienta.",
      security: withSession,
      produces: ["text/event-stream"],
      parameters: [{ name: "body", in: "body", required: true, schema: { $ref: "#/definitions/ChatInput" } }],
      responses: {
        200: { description: "Stream SSE con los eventos tool, token, done y error" },
        400: errorResponses[400],
        401: errorResponses[401],
      },
    },
  },
};

export const agentDocs: DocsModule = {
  tag: { name: TAG, description: "Agente con LangChain y Groq que consulta películas y funciones con herramientas" },
  paths,
  definitions,
};
