// Rutas de funciones. Misma convencion que /api/movies:
//   - Lectura publica (solo funciones activas de peliculas activas). optionalAuth deja que un admin vea todas.
//   - Crear / editar / eliminar: solo admin (authMiddleware + requireRole("admin")).
//   - DELETE: baja logica por defecto; ?hard=true para la baja fisica. PATCH { active: true } reactiva.
import { Router } from "express";
import {
  listScreenings,
  getScreeningById,
  createScreening,
  updateScreening,
  deleteScreening,
} from "../controllers/screenings.controller.js";
import { validateBody, validateQuery } from "../middlewares/validate.js";
import {
  createScreeningSchema,
  deleteScreeningQuerySchema,
  listScreeningsSchema,
  updateScreeningSchema,
} from "../schemas/screening.schema.js";
import { authMiddleware, optionalAuth, requireRole } from "../middlewares/auth.middleware.js";

const router = Router();
const onlyAdmin = [authMiddleware, requireRole("admin")];

router.get("/", optionalAuth, validateQuery(listScreeningsSchema), listScreenings);
router.get("/:id", optionalAuth, getScreeningById);
router.post("/", onlyAdmin, validateBody(createScreeningSchema), createScreening);
router.put("/:id", onlyAdmin, validateBody(updateScreeningSchema), updateScreening);
router.patch("/:id", onlyAdmin, validateBody(updateScreeningSchema), updateScreening);
router.delete("/:id", onlyAdmin, validateQuery(deleteScreeningQuerySchema), deleteScreening);

export default router;
