// Mapa de asientos de una funcion: filas con letras (A, B, C...) y asientos numerados (1, 2, 3...).
// Un asiento se identifica como "fila + numero", por ejemplo "C7".
export const MAX_ROWS = 20; // A..T
export const MAX_SEATS_PER_ROW = 30;

export function rowLetter(index: number): string {
  return String.fromCharCode(65 + index); // 0 -> "A"
}

// true si el asiento existe en una sala de `rows` filas x `seatsPerRow` asientos.
export function isSeatInGrid(seat: string, rows: number, seatsPerRow: number): boolean {
  const match = /^([A-Z])(\d{1,2})$/.exec(seat);
  if (!match) return false;
  const row = match[1].charCodeAt(0) - 65;
  const number = Number(match[2]);
  return row < rows && number >= 1 && number <= seatsPerRow;
}

// Devuelve los asientos que NO entran en la grilla (vacio = todos validos).
export function seatsOutsideGrid(seats: string[], rows: number, seatsPerRow: number): string[] {
  return seats.filter((seat) => !isSeatInGrid(seat, rows, seatsPerRow));
}
