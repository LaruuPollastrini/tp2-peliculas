// Junta todos los routers de la API (montados en /api). Las entidades nuevas se montan aca, no en server.ts.
import { Router } from "express";
import moviesRouter from "./movies.routes.js";
import screeningsRouter from "./screenings.routes.js";
import agentRouter from "./agent.routes.js";
import docsRouter from "./docs.routes.js";
import uploadsRouter from "./uploads.routes.js";

const router = Router();

router.use("/movies", moviesRouter); // CRUD de la consigna (escritura solo admin)
router.use("/screenings", screeningsRouter); // modelo Funciones (Nacho Abranchuk)
router.use("/agent", agentRouter); // extra: agente con LangChain (clase 14)
router.use("/uploads", uploadsRouter); // opcional: imagenes en almacenamiento externo (posters)
router.use("/docs", docsRouter); // opcional: documentacion Swagger 2.0

export default router;
