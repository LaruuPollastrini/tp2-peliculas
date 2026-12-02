// Page: ruta publica "/movies/:id". El id sale de la URL con useParams.
import { skipToken } from "@reduxjs/toolkit/query";
import { Link, useParams } from "react-router";
import { getErrorMessage } from "../lib/api";
import { GENRE_LABELS } from "../lib/genres";
import { useState } from "react";
import { formatPrice, formatShortDateTime } from "../lib/seats";
import { useGetMovieByIdQuery, useGetScreeningsQuery } from "../store/api";
import { Poster } from "../components/Poster";

// La fecha se guarda a las 00:00 UTC: se muestra en UTC para que no aparezca el dia anterior en Argentina.
const formatDate = (iso: string) => new Date(iso).toLocaleDateString("es-AR", { timeZone: "UTC" });

export const MovieDetail = () => {
  const { id } = useParams<{ id: string }>();
  // skipToken = no pedir nada si no hay id.
  const { data: movie, isLoading, error } = useGetMovieByIdQuery(id ?? skipToken);
  // Proximas funciones de esta pelicula (desde ahora). "now" se fija una vez para no repetir la consulta.
  const [now] = useState(() => new Date().toISOString());
  const { data: screenings } = useGetScreeningsQuery(
    id ? { movie: id, from: now, limit: 5, sortOrder: "asc" } : skipToken,
  );

  if (isLoading) {
    return <p className="text-topo">Cargando película...</p>;
  }

  if (error || !movie) {
    return (
      <section>
        <p className="text-red-600">No se pudo cargar la película: {getErrorMessage(error)}</p>
        <Link to="/home" className="mt-2 inline-block text-topo underline">
          Volver al catálogo
        </Link>
      </section>
    );
  }

  return (
    <section className="rounded-md border border-sand bg-lino p-6">
      <Link to="/home" className="text-sm text-topo underline">
        Volver al catálogo
      </Link>
      <div className="mt-4 flex flex-col gap-6 sm:flex-row">
        <Poster url={movie.posterUrl} title={movie.title} className="w-40 sm:w-56" />
        <div className="flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif text-5xl font-medium text-cafe">{movie.title}</h2>
            <span className="text-lg font-medium text-bronce">{movie.rating.toFixed(1)} / 10</span>
          </div>
          <p className="text-topo">Dirigida por {movie.director}</p>

          {movie.synopsis && <p className="mt-4 text-cafe">{movie.synopsis}</p>}

          <dl className="mt-4 grid grid-cols-2 gap-2 text-sm sm:max-w-md">
            <dt className="text-topo">Género</dt>
            <dd className="text-cafe">{GENRE_LABELS[movie.genre]}</dd>
            <dt className="text-topo">Duración</dt>
            <dd className="text-cafe">{movie.durationMin} minutos</dd>
            <dt className="text-topo">Estreno</dt>
            <dd className="text-cafe">{formatDate(movie.releaseDate)}</dd>
            <dt className="text-topo">Estado</dt>
            <dd className={movie.watched ? "text-oliva" : "text-topo"}>
              {movie.watched ? "Vista" : "No vista"}
            </dd>
            <dt className="text-topo">Cargada por</dt>
            <dd className="text-cafe">{movie.ownerName}</dd>
          </dl>
        </div>
      </div>

      <div className="mt-8 border-t border-sand pt-6">
        <h3 className="font-serif text-2xl font-medium text-cafe">Próximas funciones</h3>
        {screenings && screenings.data.length > 0 ? (
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {screenings.data.map((screening) => (
              <li key={screening._id}>
                <Link to={`/funciones/${screening._id}`} className="text-cafe underline-offset-4 hover:underline">
                  {formatShortDateTime(screening.startsAt)} hs, {screening.room}, {screening.format}
                  {screening.subtitled ? " subtitulada" : ""}, {formatPrice(screening.price)},{" "}
                  {screening.availableSeats} asientos libres
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-topo">Todavía no hay funciones programadas para esta película.</p>
        )}
      </div>
    </section>
  );
};
