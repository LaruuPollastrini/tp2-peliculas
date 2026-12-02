// Documentacion de la API (opcional "Swagger 2.0", servida desde el backend):
//   GET /api/docs              -> interfaz Swagger UI para leer y probar los endpoints
//   GET /api/docs/swagger.json -> la especificacion Swagger 2.0 en JSON
// Swagger UI se carga desde un CDN (sin dependencias nuevas en el backend).
import { Router, Request, Response } from "express";
import { buildSwaggerSpec } from "../docs/swagger.js";

const router = Router();
const spec = buildSwaggerSpec(); // se arma una sola vez al arrancar

const SWAGGER_UI_VERSION = "5.17.14";
const CDN = `https://cdn.jsdelivr.net/npm/swagger-ui-dist@${SWAGGER_UI_VERSION}`;

const html = `<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>API Películas y Funciones · Swagger</title>
    <link rel="stylesheet" href="${CDN}/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="${CDN}/swagger-ui-bundle.js"></script>
    <script>
      // Ruta absoluta sin dominio: funciona igual en localhost y en Render (y detras del rewrite del frontend).
      window.ui = SwaggerUIBundle({
        url: "/api/docs/swagger.json",
        dom_id: "#swagger-ui",
        docExpansion: "list",
        withCredentials: true,
      });
    </script>
  </body>
</html>`;

router.get("/swagger.json", (_req: Request, res: Response) => {
  res.json(spec);
});

router.get("/", (_req: Request, res: Response) => {
  res.type("html").send(html);
});

export default router;
