// Editor del mapa de asientos de una funcion (panel admin). Click en un asiento lo marca libre/ocupado;
// los cambios se guardan recien al apretar "Guardar asientos" (PATCH { occupiedSeats }).
import { useState } from "react";
import { getErrorMessage } from "../../lib/api";
import { formatShortDateTime } from "../../lib/seats";
import { useSetScreeningSeatsMutation } from "../../store/api";
import type { Screening } from "../../types/screening";
import { SeatMap } from "../SeatMap";

interface SeatEditorProps {
  screening: Screening;
  onClose: () => void;
}

export const SeatEditor = ({ screening, onClose }: SeatEditorProps) => {
  const [occupied, setOccupied] = useState<string[]>(screening.occupiedSeats);
  const [saveSeats, { isLoading, error }] = useSetScreeningSeatsMutation();

  const toggle = (seat: string) =>
    setOccupied((current) => (current.includes(seat) ? current.filter((s) => s !== seat) : [...current, seat]));

  const handleSave = async () => {
    const result = await saveSeats({ id: screening._id, occupiedSeats: occupied });
    if (!result.error) onClose();
  };

  const capacity = screening.rows * screening.seatsPerRow;

  return (
    <section className="flex flex-col gap-4 rounded-md border border-bronce bg-lino p-6" aria-label="Editor de asientos">
      <div>
        <h3 className="font-serif text-2xl font-medium text-cafe">
          Asientos: {screening.movie?.title ?? "Película eliminada"}
        </h3>
        <p className="text-sm text-topo">
          {formatShortDateTime(screening.startsAt)} hs, {screening.room}. Hacé click en un asiento para marcarlo como
          ocupado o libre. Libres: {capacity - occupied.length} de {capacity}.
        </p>
      </div>

      <SeatMap rows={screening.rows} seatsPerRow={screening.seatsPerRow} occupied={occupied} onToggle={toggle} />

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {getErrorMessage(error)}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={isLoading}
          className="rounded bg-cafe px-4 py-2 text-sm font-medium text-lino hover:bg-cafe-soft disabled:opacity-50"
        >
          {isLoading ? "Guardando..." : "Guardar asientos"}
        </button>
        <button type="button" onClick={onClose} className="rounded border border-sand px-4 py-2 text-sm hover:bg-sand-soft">
          Cancelar
        </button>
      </div>
    </section>
  );
};
