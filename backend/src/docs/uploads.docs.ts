// Documentacion Swagger 2.0 de /api/uploads (imagenes en almacenamiento externo).
import type { DocsModule } from "./common.js";
import { errorResponses, withSession } from "./common.js";

const TAG = "Imágenes";

const paths = {
  "/uploads/poster": {
    post: {
      tags: [TAG],
      summary: "Subir el poster de una pelicula",
      description:
        "Solo admin. Sube la imagen al almacenamiento externo (Supabase Storage, compatible con S3) y devuelve su URL " +
        "publica. Esa URL se guarda despues en la pelicula con POST o PATCH /movies (campo posterUrl): en MongoDB se " +
        "persiste unicamente la URL. JPG, PNG o WebP, hasta 2 MB.",
      security: withSession,
      consumes: ["multipart/form-data"],
      parameters: [{ name: "poster", in: "formData", type: "file", required: true, description: "La imagen del poster" }],
      responses: {
        201: {
          description: "Imagen subida",
          schema: {
            type: "object",
            properties: {
              url: {
                type: "string",
                example: "https://uswupszqvinhqtowkjqx.supabase.co/storage/v1/object/public/posters/posters/9b1d.jpg",
              },
            },
          },
        },
        400: { description: "Falta la imagen, no es JPG/PNG/WebP o pesa mas de 2 MB", schema: { $ref: "#/definitions/Error" } },
        401: errorResponses[401],
        403: errorResponses[403],
        502: { description: "El almacenamiento externo no respondio", schema: { $ref: "#/definitions/Error" } },
        503: { description: "Faltan las variables S3_* en el servidor", schema: { $ref: "#/definitions/Error" } },
      },
    },
  },
};

export const uploadsDocs: DocsModule = {
  tag: { name: TAG, description: "Pósters de películas en almacenamiento externo (Supabase Storage, compatible con S3)" },
  paths,
  definitions: {},
};
