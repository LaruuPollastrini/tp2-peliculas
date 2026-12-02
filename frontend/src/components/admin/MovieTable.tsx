// Lista de peliculas del panel admin con sus acciones. Presentacional: las acciones llegan por props.
//   - Activa:   Editar | Dar de baja (baja logica) | Eliminar definitivamente (baja fisica)
//   - Inactiva: Editar | Reactivar                 | Eliminar definitivamente
import { Link } from "react-router";
import { GENRE_LABELS } from "../../lib/genres";
import type { Movie } from "../../types/movie";
import { Poster } from "../Poster";

interface MovieTableProps {
  movies: Movie[];
  showOwner?: boolean;
  onEdit: (movie: Movie) => void;
  onDeactivate: (movie: Movie) => void;
  onReactivate: (movie: Movie) => void;
  onHardDelete: (movie: Movie) => void;
}

const buttonClass = "rounded border border-sand px-3 py-1 text-sm hover:bg-sand-soft";

export const MovieTable = ({
  movies,
  showOwner = false,
  onEdit,
  onDeactivate,
  onReactivate,
  onHardDelete,
}: MovieTableProps) => {
  return (
    <ul className="divide-y divide-sand rounded-md border border-sand bg-lino">
      {movies.map((movie) => {
        const inactive = movie.active === false;
        return (
          <li key={movie._id} className="flex flex-wrap items-center justify-between gap-4 px-4 py-3">
            <div className={`flex items-center gap-3 ${inactive ? "opacity-60" : ""}`}>
              <Poster url={movie.posterUrl} title={movie.title} showTitle={false} className="w-10" />
              <div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <Link to={`/movies/${movie._id}`} className="font-serif text-xl font-medium text-cafe hover:underline">
                    {movie.title} ({new Date(movie.releaseDate).getUTCFullYear()})
                  </Link>
                  {inactive && (
                    <span className="rounded bg-sand-soft px-2 py-0.5 text-xs text-cafe">Dada de baja</span>
                  )}
                </div>
                <p className="text-sm text-topo">
                  {movie.director}, {GENRE_LABELS[movie.genre]}, {movie.rating.toFixed(1)} / 10,{" "}
                  {movie.watched ? "vista" : "sin ver"}
                  {showOwner && `. Cargada por ${movie.ownerName}`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => onEdit(movie)} className={buttonClass}>
                Editar
              </button>
              {inactive ? (
                <button type="button" onClick={() => onReactivate(movie)} className={buttonClass}>
                  Reactivar
                </button>
              ) : (
                <button type="button" onClick={() => onDeactivate(movie)} className={buttonClass}>
                  Dar de baja
                </button>
              )}
              <button
                type="button"
                onClick={() => onHardDelete(movie)}
                className="rounded border border-red-300 px-3 py-1 text-sm text-red-700 hover:bg-red-50"
              >
                Eliminar definitivamente
              </button>
            </div>
          </li>
        );
      })}
      {movies.length === 0 && <li className="px-4 py-3 text-sm text-topo">No hay películas para mostrar.</li>}
    </ul>
  );
};
