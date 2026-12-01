// Mapping entre (metodo HTTP + ruta) y controller. Sin logica de negocio.
//
// Requisito minimo de la consigna:
//   - Lectura: publica (solo peliculas activas). optionalAuth deja que un admin vea tambien las inactivas.
//   - Crear / editar / eliminar: solo admin (authMiddleware + requireRole("admin")).
//   - DELETE: baja logica por defecto; ?hard=true para la baja fisica. PATCH { active: true } reactiva.
import { Router } from "express";
import {
  listMovies,
  getMovieById,
  createMovie,
  updateMovie,
  deleteMovie,
} from "../controllers/movies.controller.js";
import { validateBody, validateQuery } from "../middlewares/validate.js";
import {
  createMovieSchema,
  deleteMovieQuerySchema,
  listMoviesSchema,
  updateMovieSchema,
} from "../schemas/movie.schema.js";
import { authMiddleware, optionalAuth, requireRole } from "../middlewares/auth.middleware.js";

const router = Router();
const onlyAdmin = [authMiddleware, requireRole("admin")];

router.get("/", optionalAuth, validateQuery(listMoviesSchema), listMovies);
router.get("/:id", optionalAuth, getMovieById);
router.post("/", onlyAdmin, validateBody(createMovieSchema), createMovie);
router.put("/:id", onlyAdmin, validateBody(updateMovieSchema), updateMovie);
router.patch("/:id", onlyAdmin, validateBody(updateMovieSchema), updateMovie);
router.delete("/:id", onlyAdmin, validateQuery(deleteMovieQuerySchema), deleteMovie);

export default router;
