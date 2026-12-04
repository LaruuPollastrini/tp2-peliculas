// Controller de funciones = capa HTTP: lee req, llama al service, traduce el resultado a status + JSON.
import { Request, Response } from "express";
import { isValidObjectId } from "mongoose";
import * as screeningsService from "../services/screenings.service.js";
import { ScreeningValidationError } from "../services/screenings.service.js";
import {
  CreateScreeningInput,
  DeleteScreeningQuery,
  ListScreeningsInput,
  UpdateScreeningInput,
} from "../schemas/screening.schema.js";
import { IScreeningDocument } from "../models/Screening.js";

function sendError(res: Response, status: number, message: string): void {
  res.status(status).json({ success: false, error: { message } });
}

function isAdmin(req: Request): boolean {
  return req.user?.role === "admin";
}

// Errores de datos (de negocio o de Mongoose) -> 400. El resto -> 500.
function handleError(res: Response, error: unknown, fallback: string): void {
  if (error instanceof ScreeningValidationError || (error instanceof Error && error.name === "ValidationError")) {
    sendError(res, 400, error.message);
    return;
  }
  console.error(`[screenings] ${fallback}:`, error);
  sendError(res, 500, fallback);
}

// Para la vista publica una funcion "existe" si esta activa y su pelicula tambien.
function isPublic(screening: IScreeningDocument): boolean {
  const movie = screening.movie as unknown as { active?: boolean } | null;
  return screening.active !== false && movie !== null && movie.active !== false;
}

// GET /api/screenings — cartelera publica: solo funciones activas y, si no se pide otra fecha con ?from=,
// solo las que todavia no empezaron (una funcion que ya paso no se puede ver). Un admin ve todas
// (pasadas incluidas) y puede pedir status=inactive|all.
export async function listScreenings(req: Request, res: Response): Promise<void> {
  const query = res.locals.query as ListScreeningsInput;
  const input: ListScreeningsInput = isAdmin(req)
    ? query
    : { ...query, status: "active", from: query.from ?? new Date() };
  try {
    res.status(200).json(await screeningsService.listScreenings(input));
  } catch (error) {
    handleError(res, error, "No se pudieron obtener las funciones");
  }
}

// GET /api/screenings/:id
export async function getScreeningById(req: Request<{ id: string }>, res: Response): Promise<void> {
  if (!isValidObjectId(req.params.id)) {
    sendError(res, 400, "El id no es valido");
    return;
  }
  try {
    const screening = await screeningsService.findScreeningById(req.params.id);
    if (!screening || (!isPublic(screening) && !isAdmin(req))) {
      sendError(res, 404, "Funcion no encontrada");
      return;
    }
    res.status(200).json(screening);
  } catch (error) {
    handleError(res, error, "No se pudo obtener la funcion");
  }
}

// POST /api/screenings (solo admin)
export async function createScreening(req: Request<{}, {}, CreateScreeningInput>, res: Response): Promise<void> {
  try {
    res.status(201).json(await screeningsService.createScreening(req.body));
  } catch (error) {
    handleError(res, error, "No se pudo crear la funcion");
  }
}

// PUT / PATCH /api/screenings/:id (solo admin). PATCH { occupiedSeats: [...] } actualiza el mapa de asientos.
export async function updateScreening(
  req: Request<{ id: string }, {}, UpdateScreeningInput>,
  res: Response
): Promise<void> {
  if (!isValidObjectId(req.params.id)) {
    sendError(res, 400, "El id no es valido");
    return;
  }
  try {
    const updated = await screeningsService.updateScreening(req.params.id, req.body);
    if (!updated) {
      sendError(res, 404, "Funcion no encontrada");
      return;
    }
    res.status(200).json(updated);
  } catch (error) {
    handleError(res, error, "No se pudo actualizar la funcion");
  }
}

// DELETE /api/screenings/:id -> baja logica (200). ?hard=true -> baja fisica (204).
export async function deleteScreening(req: Request<{ id: string }>, res: Response): Promise<void> {
  if (!isValidObjectId(req.params.id)) {
    sendError(res, 400, "El id no es valido");
    return;
  }
  const { hard } = res.locals.query as DeleteScreeningQuery;
  try {
    if (!hard) {
      const deactivated = await screeningsService.deactivateScreening(req.params.id);
      if (!deactivated) {
        sendError(res, 404, "Funcion no encontrada");
        return;
      }
      res.status(200).json(deactivated);
      return;
    }
    const deleted = await screeningsService.deleteScreening(req.params.id);
    if (!deleted) {
      sendError(res, 404, "Funcion no encontrada");
      return;
    }
    res.status(204).send();
  } catch (error) {
    handleError(res, error, "No se pudo eliminar la funcion");
  }
}
