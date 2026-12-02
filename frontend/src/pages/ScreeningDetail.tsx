// Ruta publica "/funciones/:id": datos de la funcion y su mapa de asientos (solo lectura).
import { skipToken } from "@reduxjs/toolkit/query";
import { Link, useParams } from "react-router";
import { getErrorMessage } from "../lib/api";
import { formatDateTime, formatPrice } from "../lib/seats";
import { useGetScreeningByIdQuery } from "../store/api";
import { SeatMap } from "../components/SeatMap";
import { Poster } from "../components/Poster";

export const ScreeningDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { data: screening, isLoading, error } = useGetScreeningByIdQuery(id ?? skipToken);

  if (isLoading) return <p className="text-topo">Cargando función...</p>;

  if (error || !screening) {
    return (
      <section>
        <p className="text-red-600">No se pudo cargar la función: {getErrorMessage(error)}</p>
        <Link to="/funciones" className="mt-2 inline-block text-topo underline">
          Volver a la cartelera
        </Link>
      </section>
    );
  }

  const capacity = screening.rows * screening.seatsPerRow;

  return (
    <section className="flex flex-col gap-6 rounded-md border border-sand bg-lino p-6">
      <div className="flex gap-5">
        {screening.movie && (
          <Poster url={screening.movie.posterUrl} title={screening.movie.title} className="w-24 sm:w-32" />
        )}
        <div>
          <Link to="/funciones" className="text-sm text-topo underline">
            Volver a la cartelera
          </Link>
          <h2 className="mt-2 font-serif text-5xl font-medium text-cafe">
            {screening.movie ? (
              <Link to={`/movies/${screening.movie._id}`} className="hover:underline">
                {screening.movie.title}
              </Link>
            ) : (
              "Película no disponible"
            )}
          </h2>
          <p className="mt-1 text-topo first-letter:uppercase">{formatDateTime(screening.startsAt)} hs</p>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-2 text-sm sm:max-w-md">
        <dt className="text-topo">Sala</dt>
        <dd className="text-cafe">{screening.room}</dd>
        <dt className="text-topo">Formato</dt>
        <dd className="text-cafe">
          {screening.format}
          {screening.subtitled ? ", subtitulada" : ""}
        </dd>
        <dt className="text-topo">Precio</dt>
        <dd className="text-cafe">{formatPrice(screening.price)}</dd>
        <dt className="text-topo">Asientos libres</dt>
        <dd className="text-cafe">
          {screening.availableSeats} de {capacity}
        </dd>
      </dl>

      <SeatMap rows={screening.rows} seatsPerRow={screening.seatsPerRow} occupied={screening.occupiedSeats} />
    </section>
  );
};
