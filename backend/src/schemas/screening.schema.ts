import { z } from "zod";
import { isValidObjectId } from "mongoose";
import { FORMATS } from "../models/Screening.js";
import { MAX_ROWS, MAX_SEATS_PER_ROW, seatsOutsideGrid } from "../lib/seats.js";

const objectId = (message: string) => z.string({ error: message }).refine((value) => isValidObjectId(value), { error: message });

// Asiento: letra de fila + numero, ej "C7".
const seatSchema = z.string().regex(/^[A-Z]\d{1,2}$/, { error: 'Cada asiento debe tener el formato fila+numero, ej "C7"' });
const seatsSchema = z
  .array(seatSchema, { error: "occupiedSeats debe ser una lista de asientos" })
  .max(MAX_ROWS * MAX_SEATS_PER_ROW)
  .refine((seats) => new Set(seats).size === seats.length, { error: "Hay asientos repetidos" });

// Query string del listado. GET /api/screenings?page=1&limit=12&movie=<id>&format=3D&from=2026-12-01&status=all
export const listScreeningsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  movie: objectId("El id de la pelicula no es valido").optional(),
  format: z.enum(FORMATS).optional(),
  // Solo funciones desde esta fecha (por defecto, todas).
  from: z.coerce.date({ error: "La fecha 'from' no es valida" }).optional(),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
  // Baja logica: solo un admin puede pedir "inactive" o "all"; para el resto el controller fuerza "active".
  status: z.enum(["active", "inactive", "all"]).default("active"),
});

// DELETE /api/screenings/:id -> baja logica. ?hard=true -> baja fisica.
export const deleteScreeningQuerySchema = z.object({
  hard: z
    .enum(["true", "false"], { error: 'hard debe ser "true" o "false"' })
    .transform((value) => value === "true")
    .default(false),
});

const screeningFields = {
  movie: objectId("La pelicula es obligatoria"),
  room: z.string({ error: "La sala es obligatoria" }).trim().min(1, "La sala es obligatoria").max(40, "Maximo 40 caracteres"),
  // Acepta "2026-12-15T20:30" o un ISO completo.
  startsAt: z.coerce.date({ error: "La fecha y hora no es valida" }),
  price: z
    .number({ error: "El precio debe ser un numero" })
    .min(0, "El precio no puede ser negativo")
    .max(1_000_000, "El precio es demasiado alto"),
  format: z.enum(FORMATS, { error: `El formato debe ser uno de: ${FORMATS.join(", ")}` }),
  subtitled: z.boolean({ error: "subtitled debe ser true o false" }).optional(),
  rows: z
    .number({ error: "Las filas deben ser un numero" })
    .int("Las filas deben ser un numero entero")
    .min(1, "Minimo 1 fila")
    .max(MAX_ROWS, `Maximo ${MAX_ROWS} filas`),
  seatsPerRow: z
    .number({ error: "Los asientos por fila deben ser un numero" })
    .int("Los asientos por fila deben ser un numero entero")
    .min(1, "Minimo 1 asiento por fila")
    .max(MAX_SEATS_PER_ROW, `Maximo ${MAX_SEATS_PER_ROW} asientos por fila`),
  occupiedSeats: seatsSchema.optional(),
};

export const createScreeningSchema = z.object(screeningFields).superRefine((data, ctx) => {
  // La cartelera publica muestra solo funciones que no empezaron: una funcion en el pasado no se veria nunca.
  if (data.startsAt.getTime() <= Date.now()) {
    ctx.addIssue({ code: "custom", path: ["startsAt"], message: "La funcion tiene que ser en una fecha y hora futura" });
  }
  const outside = seatsOutsideGrid(data.occupiedSeats ?? [], data.rows, data.seatsPerRow);
  if (outside.length > 0) {
    ctx.addIssue({ code: "custom", path: ["occupiedSeats"], message: `Asientos fuera de la sala: ${outside.join(", ")}` });
  }
});

// Editar: todo opcional, pero al menos un campo. "active" permite reactivar (PATCH { "active": true }).
// Que los asientos ocupados entren en la grilla se valida en el service, contra la funcion guardada.
export const updateScreeningSchema = z
  .object({ ...screeningFields, active: z.boolean({ error: "active debe ser true o false" }) })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { error: "Envia al menos un campo para actualizar" });

export type ListScreeningsInput = z.infer<typeof listScreeningsSchema>;
export type CreateScreeningInput = z.infer<typeof createScreeningSchema>;
export type UpdateScreeningInput = z.infer<typeof updateScreeningSchema>;
export type DeleteScreeningQuery = z.infer<typeof deleteScreeningQuerySchema>;
