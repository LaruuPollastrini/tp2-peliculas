// Controller de subida de imagenes. El archivo ya llega en req.file (lo lee multer en la ruta).
import { Request, Response } from "express";
import { isStorageConfigured, uploadImage } from "../lib/storage.js";

function sendError(res: Response, status: number, message: string): void {
  res.status(status).json({ success: false, error: { message } });
}

// POST /api/uploads/poster (solo admin) -> 201 { url }
// La URL se manda despues en el alta o la edicion de la pelicula (campo posterUrl).
export async function uploadPoster(req: Request, res: Response): Promise<void> {
  if (!isStorageConfigured) {
    sendError(res, 503, "El almacenamiento de imagenes no esta configurado en el servidor");
    return;
  }
  if (!req.file) {
    sendError(res, 400, 'Falta la imagen: mandala en el campo "poster" (multipart/form-data)');
    return;
  }

  try {
    const url = await uploadImage("posters", req.file);
    console.log(`[uploads] poster subido por ${req.user?.email}: ${url}`);
    res.status(201).json({ url });
  } catch (error) {
    console.error("[uploads] error subiendo el poster:", error);
    sendError(res, 502, "No se pudo subir la imagen al almacenamiento externo");
  }
}
