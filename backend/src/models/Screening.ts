// Modelo Funcion (screening): una pelicula proyectada en una sala, en una fecha y hora, con su mapa de asientos.
import { Schema, model, Document, Model, Types } from "mongoose";
import { MAX_ROWS, MAX_SEATS_PER_ROW } from "../lib/seats.js";

export const FORMATS = ["2D", "3D", "IMAX"] as const;
export type Format = (typeof FORMATS)[number];

export interface IScreening {
  movie: Types.ObjectId; // referencia a Movie
  room: string; // texto: "Sala 2"
  startsAt: Date; // fecha y hora
  price: number; // numero
  format: Format; // texto (enum)
  subtitled: boolean; // booleano
  rows: number; // numero: filas de la sala (A, B, C...)
  seatsPerRow: number; // numero: asientos por fila
  occupiedSeats: string[]; // asientos ocupados, ej ["A3", "C7"]
  active: boolean; // baja logica: false = dada de baja (no se ve en la vista publica)
}

export interface IScreeningDocument extends IScreening, Document {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  availableSeats: number; // virtual
}

const screeningSchema = new Schema<IScreeningDocument>(
  {
    movie: { type: Schema.Types.ObjectId, ref: "Movie", required: [true, "Movie is required"], index: true },
    room: { type: String, required: [true, "Room is required"], trim: true, maxlength: 40 },
    startsAt: { type: Date, required: [true, "Start date is required"], index: true },
    price: { type: Number, required: [true, "Price is required"], min: 0, max: 1_000_000 },
    format: { type: String, required: [true, "Format is required"], enum: FORMATS },
    subtitled: { type: Boolean, default: false },
    rows: { type: Number, required: true, min: 1, max: MAX_ROWS },
    seatsPerRow: { type: Number, required: true, min: 1, max: MAX_SEATS_PER_ROW },
    occupiedSeats: { type: [String], default: [] },
    active: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
    // Incluye los virtuals (availableSeats) en el JSON que devuelve la API.
    toJSON: { virtuals: true },
  }
);

// Asientos disponibles = capacidad - ocupados. Se calcula, no se guarda: nunca queda desactualizado.
screeningSchema.virtual("availableSeats").get(function (this: IScreeningDocument) {
  return this.rows * this.seatsPerRow - this.occupiedSeats.length;
});

const Screening: Model<IScreeningDocument> = model<IScreeningDocument>("Screening", screeningSchema);

export default Screening;
