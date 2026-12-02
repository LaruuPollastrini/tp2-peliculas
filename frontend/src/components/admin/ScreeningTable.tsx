// Lista de funciones del panel admin con sus acciones. Presentacional: las acciones llegan por props.
import { Link } from "react-router";
import { formatPrice, formatShortDateTime } from "../../lib/seats";
import type { Screening } from "../../types/screening";

interface ScreeningTableProps {
  screenings: Screening[];
  onEdit: (screening: Screening) => void;
  onSeats: (screening: Screening) => void;
  onDeactivate: (screening: Screening) => void;
  onReactivate: (screening: Screening) => void;
  onHardDelete: (screening: Screening) => void;
}

const buttonClass = "rounded border border-sand px-3 py-1 text-sm hover:bg-sand-soft";

export const ScreeningTable = ({
  screenings,
  onEdit,
  onSeats,
  onDeactivate,
  onReactivate,
  onHardDelete,
}: ScreeningTableProps) => (
  <ul className="divide-y divide-sand rounded-md border border-sand bg-lino">
    {screenings.map((screening) => {
      const inactive = screening.active === false;
      return (
        <li key={screening._id} className="flex flex-wrap items-center justify-between gap-4 px-4 py-3">
          <div className={inactive ? "opacity-60" : ""}>
            <div className="flex flex-wrap items-baseline gap-2">
              <Link to={`/funciones/${screening._id}`} className="font-serif text-xl font-medium text-cafe hover:underline">
                {screening.movie?.title ?? "Película eliminada"}
              </Link>
              {inactive && <span className="rounded bg-sand-soft px-2 py-0.5 text-xs text-cafe">Dada de baja</span>}
            </div>
            <p className="text-sm text-topo">
              {formatShortDateTime(screening.startsAt)} hs, {screening.room}, {screening.format}
              {screening.subtitled ? " subtitulada" : ""}, {formatPrice(screening.price)},{" "}
              {screening.availableSeats} de {screening.rows * screening.seatsPerRow} asientos libres
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => onEdit(screening)} className={buttonClass}>
              Editar
            </button>
            <button type="button" onClick={() => onSeats(screening)} className={buttonClass}>
              Asientos
            </button>
            {inactive ? (
              <button type="button" onClick={() => onReactivate(screening)} className={buttonClass}>
                Reactivar
              </button>
            ) : (
              <button type="button" onClick={() => onDeactivate(screening)} className={buttonClass}>
                Dar de baja
              </button>
            )}
            <button
              type="button"
              onClick={() => onHardDelete(screening)}
              className="rounded border border-red-300 px-3 py-1 text-sm text-red-700 hover:bg-red-50"
            >
              Eliminar definitivamente
            </button>
          </div>
        </li>
      );
    })}
    {screenings.length === 0 && <li className="px-4 py-3 text-sm text-topo">No hay funciones para mostrar.</li>}
  </ul>
);
