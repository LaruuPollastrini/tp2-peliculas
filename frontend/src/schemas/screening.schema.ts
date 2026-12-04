import { z } from "zod";
import { FORMATS, type Screening } from "../types/screening";
import { MAX_ROWS, MAX_SEATS_PER_ROW, toLocalInput } from "../lib/seats";

// Mismas reglas que createScreeningSchema del backend, con mensajes para el formulario.
// Los numericos usan valueAsNumber: vacio llega como NaN y z.number lo rechaza.
export const screeningSchema = z.object({
  movie: z.string().min(1, { error: "Elegí una película" }),
  room: z.string().trim().min(1, { error: "La sala es obligatoria" }).max(40, { error: "Máximo 40 caracteres" }),
  // <input type="datetime-local">: "AAAA-MM-DDTHH:MM" (o "" si esta vacio).
  startsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, { error: "La fecha y hora es obligatoria" }),
  price: z
    .number({ error: "El precio debe ser un número" })
    .min(0, { error: "El precio no puede ser negativo" })
    .max(1_000_000, { error: "El precio es demasiado alto" }),
  format: z.enum(FORMATS, { error: "Elegí un formato" }),
  subtitled: z.boolean(),
  rows: z
    .number({ error: "Las filas deben ser un número" })
    .int({ error: "Las filas deben ser un número entero" })
    .min(1, { error: "Mínimo 1 fila" })
    .max(MAX_ROWS, { error: `Máximo ${MAX_ROWS} filas` }),
  seatsPerRow: z
    .number({ error: "Los asientos por fila deben ser un número" })
    .int({ error: "Los asientos por fila deben ser un número entero" })
    .min(1, { error: "Mínimo 1 asiento por fila" })
    .max(MAX_SEATS_PER_ROW, { error: `Máximo ${MAX_SEATS_PER_ROW} asientos por fila` }),
});

export type ScreeningFormValues = z.infer<typeof screeningSchema>;

// Alta: ademas, la fecha tiene que ser futura (igual que el backend). En la edicion no se exige,
// para poder corregir el precio o la sala de una funcion que ya paso.
export const newScreeningSchema = screeningSchema.refine(
  (values) => new Date(values.startsAt).getTime() > Date.now(),
  { path: ["startsAt"], error: "Tiene que ser una fecha y hora futura" }
);

export const emptyScreening: ScreeningFormValues = {
  movie: "",
  room: "",
  startsAt: "",
  price: NaN,
  format: "2D",
  subtitled: false,
  rows: 8,
  seatsPerRow: 12,
};

export const toScreeningFormValues = (screening: Screening): ScreeningFormValues => ({
  movie: screening.movie?._id ?? "",
  room: screening.room,
  startsAt: toLocalInput(screening.startsAt),
  price: screening.price,
  format: screening.format,
  subtitled: screening.subtitled,
  rows: screening.rows,
  seatsPerRow: screening.seatsPerRow,
});
