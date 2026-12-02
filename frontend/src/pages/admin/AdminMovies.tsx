// Ruta privada por rol "/admin" (solo admin). ABM de TODAS las peliculas sobre /api/movies,
// cuyas rutas de escritura estan protegidas en el backend con authMiddleware + requireRole("admin").
// Bajas: "Dar de baja" = baja logica (se puede reactivar); "Eliminar definitivamente" = baja fisica.
// Las dos pasan por una ventana modal de confirmacion.
import { useState } from "react";
import { getErrorMessage } from "../../lib/api";
import { LIMIT_OPTIONS, useMovieListParams } from "../../lib/use-movie-list-params";
import { usePageGuard } from "../../lib/use-page-guard";
import type { MovieFormValues } from "../../schemas/movie.schema";
import {
  useCreateMovieMutation,
  useDeleteMovieMutation,
  useGetMoviesQuery,
  useSetMovieActiveMutation,
  useUpdateMovieMutation,
} from "../../store/api";
import type { Movie } from "../../types/movie";
import { MovieForm } from "../../components/admin/MovieForm";
import { MovieTable } from "../../components/admin/MovieTable";
import { MovieFilters } from "../../components/MovieFilters";
import { Pagination } from "../../components/Pagination";
import { ConfirmModal } from "../../components/ConfirmModal";

// La baja pendiente de confirmar en el modal (null = modal cerrado).
type PendingDelete = { movie: Movie; hard: boolean } | null;

export const AdminMovies = () => {
  const { filters, query, page, limit, setFilters, setPage, setLimit } = useMovieListParams(12);
  const { data, error: loadError } = useGetMoviesQuery(query);
  // Si se elimina la ultima pelicula de la ultima pagina, se pasa a la anterior en vez de quedar vacia.
  usePageGuard(page, data?.meta.totalPages, setPage);
  const [createMovie] = useCreateMovieMutation();
  const [updateMovie] = useUpdateMovieMutation();
  const [deleteMovie, { isLoading: deleting }] = useDeleteMovieMutation();
  const [setMovieActive, { error: reactivateError }] = useSetMovieActiveMutation();
  // Estado de UI de esta pantalla: no es global, se queda en useState.
  const [editing, setEditing] = useState<Movie | null>(null);
  const [pending, setPending] = useState<PendingDelete>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleSave = async (values: MovieFormValues) => {
    if (editing) {
      await updateMovie({ id: editing._id, values }).unwrap();
      setEditing(null);
    } else {
      await createMovie(values).unwrap();
    }
  };

  const askDelete = (movie: Movie, hard: boolean) => {
    setDeleteError(null);
    setPending({ movie, hard });
  };

  const closeModal = () => {
    setPending(null);
    setDeleteError(null);
  };

  // Recien aca se llama al backend: solo despues de "Confirmar" en el modal.
  const confirmDelete = async () => {
    if (!pending) return;
    const result = await deleteMovie({ id: pending.movie._id, hard: pending.hard });
    if (result.error) {
      setDeleteError(getErrorMessage(result.error));
      return;
    }
    if (editing?._id === pending.movie._id) setEditing(null);
    closeModal();
  };

  const error = loadError ?? reactivateError;

  return (
    <section className="flex flex-col gap-6">
      <h2 className="font-serif text-3xl font-medium text-cafe">Panel de administración: películas</h2>

      <MovieForm movie={editing} onSave={handleSave} onCancel={() => setEditing(null)} />

      <MovieFilters value={filters} onChange={setFilters} showStatus />

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {getErrorMessage(error)}
        </p>
      )}

      <MovieTable
        movies={data?.data ?? []}
        showOwner
        onEdit={setEditing}
        onDeactivate={(movie) => askDelete(movie, false)}
        onReactivate={(movie) => setMovieActive({ id: movie._id, active: true })}
        onHardDelete={(movie) => askDelete(movie, true)}
      />

      {data && (
        <Pagination
          page={data.meta.page}
          totalPages={data.meta.totalPages}
          total={data.meta.total}
          onPageChange={setPage}
          limit={limit}
          limitOptions={LIMIT_OPTIONS}
          onLimitChange={setLimit}
        />
      )}

      <ConfirmModal
        open={pending !== null}
        danger={pending?.hard}
        busy={deleting}
        error={deleteError}
        title={pending?.hard ? "Eliminar definitivamente" : "Dar de baja"}
        confirmLabel={pending?.hard ? "Eliminar definitivamente" : "Dar de baja"}
        message={
          pending?.hard ? (
            <>
              Se va a borrar <strong>{pending.movie.title}</strong> de la base de datos. Esta acción no se puede
              deshacer.
            </>
          ) : (
            <>
              <strong>{pending?.movie.title}</strong> va a dejar de verse en el catálogo público. Podés reactivarla
              cuando quieras desde este panel.
            </>
          )
        }
        onConfirm={confirmDelete}
        onCancel={closeModal}
      />
    </section>
  );
};
