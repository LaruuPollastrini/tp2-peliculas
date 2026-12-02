// Mapa de asientos de una funcion. Presentacional:
//   - Sin onToggle: solo lectura (vista publica): muestra libres y ocupados.
//   - Con onToggle: el admin hace click en un asiento para marcarlo libre/ocupado.
import { rowLetter, seatId } from "../lib/seats";

interface SeatMapProps {
  rows: number;
  seatsPerRow: number;
  occupied: string[];
  onToggle?: (seat: string) => void;
}

export const SeatMap = ({ rows, seatsPerRow, occupied, onToggle }: SeatMapProps) => {
  const occupiedSet = new Set(occupied);
  const editable = Boolean(onToggle);

  return (
    <div className="flex flex-col items-center gap-4">
      {/* La pantalla va arriba: asi el publico entiende de que lado esta cada fila. */}
      <div className="w-full max-w-md rounded-sm bg-sand py-1 text-center text-xs tracking-wide text-topo">Pantalla</div>

      <div className="max-w-full overflow-x-auto pb-2">
        <table className="border-separate border-spacing-1" aria-label="Mapa de asientos">
          <tbody>
            {Array.from({ length: rows }, (_, r) => (
              <tr key={r}>
                <th scope="row" className="pr-2 text-xs font-medium text-topo">
                  {rowLetter(r)}
                </th>
                {Array.from({ length: seatsPerRow }, (_, s) => {
                  const id = seatId(r, s + 1);
                  const isOccupied = occupiedSet.has(id);
                  const base = "flex h-7 w-7 items-center justify-center rounded-t-md text-[10px]";
                  const color = isOccupied ? "bg-cafe text-lino" : "border border-sand bg-lino text-topo";
                  return (
                    <td key={id}>
                      {editable ? (
                        <button
                          type="button"
                          onClick={() => onToggle?.(id)}
                          aria-pressed={isOccupied}
                          aria-label={`Asiento ${id}, ${isOccupied ? "ocupado" : "libre"}`}
                          className={`${base} ${color} cursor-pointer hover:ring-1 hover:ring-bronce`}
                        >
                          {s + 1}
                        </button>
                      ) : (
                        <span
                          role="img"
                          aria-label={`Asiento ${id}, ${isOccupied ? "ocupado" : "libre"}`}
                          className={`${base} ${color}`}
                        >
                          {s + 1}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex gap-4 text-xs text-topo">
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded-sm border border-sand bg-lino" /> Libre
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded-sm bg-cafe" /> Ocupado
        </span>
      </div>
    </div>
  );
};
