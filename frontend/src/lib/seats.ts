// Mismas reglas que backend/src/lib/seats.ts: filas con letras (A, B...) y asientos numerados.
export const MAX_ROWS = 20;
export const MAX_SEATS_PER_ROW = 30;

export const rowLetter = (index: number) => String.fromCharCode(65 + index); // 0 -> "A"
export const seatId = (rowIndex: number, number: number) => `${rowLetter(rowIndex)}${number}`;

// Fechas de las funciones: se guardan en UTC y se muestran en la hora local del navegador.
export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("es-AR", { dateStyle: "full", timeStyle: "short" });

export const formatShortDateTime = (iso: string) =>
  new Date(iso).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export const formatPrice = (price: number) =>
  price.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

// <input type="datetime-local"> trabaja con hora local SIN zona ("2026-12-20T20:30").
// toLocalInput: ISO del backend -> valor del input. toIso: valor del input -> ISO con zona para el backend.
export const toLocalInput = (iso: string) => {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
export const toIso = (localValue: string) => new Date(localValue).toISOString();
