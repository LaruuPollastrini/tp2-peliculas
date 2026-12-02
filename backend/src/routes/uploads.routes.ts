// Rutas de subida de imagenes (opcional "Imagenes en almacenamiento externo").
//   POST /api/uploads/poster  -> sube un poster (solo admin) y devuelve su URL publica.
// multer lee el multipart/form-data EN MEMORIA (no toca el disco de Render, que se borra en cada deploy)
// y el controller lo manda al bucket.
import { NextFunction, Request, Response, Router } from "express";
import multer from "multer";
import { uploadPoster } from "../controllers/uploads.controller.js";
import { authMiddleware, requireRole } from "../middlewares/auth.middleware.js";
import { ALLOWED_IMAGE_TYPES } from "../lib/storage.js";

const MAX_SIZE_MB = 2;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE_MB * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (file.mimetype in ALLOWED_IMAGE_TYPES) callback(null, true);
    else callback(new Error("La imagen tiene que ser JPG, PNG o WebP"));
  },
});

// Envuelve a multer para que sus errores salgan como 400 en nuestro formato (y no como 500).
function readPoster(req: Request, res: Response, next: NextFunction): void {
  upload.single("poster")(req, res, (error: unknown) => {
    if (!error) {
      next();
      return;
    }
    const message =
      error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE"
        ? `La imagen no puede pesar mas de ${MAX_SIZE_MB} MB`
        : error instanceof Error
          ? error.message
          : "No se pudo leer la imagen";
    res.status(400).json({ success: false, error: { message } });
  });
}

const router = Router();

router.post("/poster", authMiddleware, requireRole("admin"), readPoster, uploadPoster);

export default router;
