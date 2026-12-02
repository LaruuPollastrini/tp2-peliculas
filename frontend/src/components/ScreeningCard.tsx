// Tarjeta de una funcion en la cartelera. Toda la tarjeta lleva al detalle con el mapa de asientos.
import { Link } from "react-router";
import { formatPrice, formatShortDateTime } from "../lib/seats";
import type { Screening } from "../types/screening";
import { Poster } from "./Poster";

export const ScreeningCard = ({ screening }: { screening: Screening }) => {
  const { movie } = screening;
  return (
    <Link
      to={`/funciones/${screening._id}`}
      className="group flex gap-4 rounded-md border border-sand bg-lino p-6 transition-colors hover:border-topo"
    >
      <Poster url={movie?.posterUrl} title={movie?.title ?? ""} showTitle={false} className="w-20" />
      <article className="flex flex-1 flex-col">
        <p className="text-xs text-topo">
          {screening.room}, {screening.format}
          {screening.subtitled ? ", subtitulada" : ""}
        </p>
        <h3 className="mt-2 font-serif text-3xl leading-tight font-medium text-cafe group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
          {movie?.title ?? "Película no disponible"}
        </h3>
        <p className="mt-1 text-sm text-topo">{formatShortDateTime(screening.startsAt)} hs</p>
        <div className="mt-auto flex items-center justify-between border-t border-sand pt-4 text-sm">
          <span className="font-medium text-bronce">{formatPrice(screening.price)}</span>
          <span className={screening.availableSeats > 0 ? "text-oliva" : "text-red-700"}>
            {screening.availableSeats > 0 ? `${screening.availableSeats} asientos libres` : "Agotada"}
          </span>
        </div>
      </article>
    </Link>
  );
};
