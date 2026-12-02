// Ruta privada por rol "/admin/funciones" (solo admin). ABM de funciones sobre /api/screenings,
// cuyas rutas de escritura estan protegidas en el backend con authMiddleware + requireRole("admin").
// Bajas: "Dar de baja" = baja logica (se puede reactivar); "Eliminar definitivamente" = baja fisica.
// Las dos pasan por la ventana modal de confirmacion. "Asientos" abre el editor del mapa de la sala.
import { useState } from "react";
import { getErrorMessage } from "../../lib/api";
import { formatShortDateTime } from "../../lib/seats";
import type { ScreeningFormValues } from "../../schemas/screening.schema";
import {
  useCreateScreeningMutation,
  useDeleteScreeningMutation,
  useGetMoviesQuery,
  useGetScreeningsQuery,
  useSetScreeningActiveMutation,
  useUpdateScreeningMutation,
} from "../../store/api";
import type { Screening, ScreeningQuery } from "../../types/screening";
import { ScreeningForm } from "../../components/admin/ScreeningForm";
import { ScreeningTable } from "../../components/admin/ScreeningTable";
import { SeatEditor } from "../../components/admin/SeatEditor";
import { Pagination } from "../../components/Pagination";
import { ConfirmModal } from "../../components/ConfirmModal";

type Status = NonNullable<ScreeningQuery["status"]>;
type PendingDelete = { screening: Screening; hard: boolean } | null;

const STATUS_LABELS: Record<Status, string> = {
  active: "Activas",
  inactive: "Dadas de baja",
  all: "Todas",
};

export const AdminScreenings = () => {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<Status>("active");
  const { data, error: loadError } = useGetScreeningsQuery({ page, limit: 10, status, sortOrder: "asc" });
  // Peliculas activas para el selector del formulario.
  const { data: movies } = useGetMoviesQuery({ limit: 50, sortBy: "title", sortOrder: "asc" });
  const [createScreening] = useCreateScreeningMutation();
  const [updateScreening] = useUpdateScreeningMutation();
  const [deleteScreening, { isLoading: deleting }] = useDeleteScreeningMutation();
  const [setScreeningActive, { error: reactivateError }] = useSetScreeningActiveMutation();

  const [editing, setEditing] = useState<Screening | null>(null);
  const [seatsOf, setSeatsOf] = useState<Screening | null>(null);
  const [pending, setPending] = useState<PendingDelete>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleSave = async (values: ScreeningFormValues) => {
    if (editing) {
      await updateScreening({ id: editing._id, values }).unwrap();
      setEditing(null);
    } else {
      await createScreening(values).unwrap();
    }
  };

  const askDelete = (screening: Screening, hard: boolean) => {
    setDeleteError(null);
    setPending({ screening, hard });
  };

  const closeModal = () => {
    setPending(null);
    setDeleteError(null);
  };

  const confirmDelete = async () => {
    if (!pending) return;
    const result = await deleteScreening({ id: pending.screening._id, hard: pending.hard });
    if (result.error) {
      setDeleteError(getErrorMessage(result.error));
      return;
    }
    if (editing?._id === pending.screening._id) setEditing(null);
    if (seatsOf?._id === pending.screening._id) setSeatsOf(null);
    closeModal();
  };

  const error = loadError ?? reactivateError;
  const pendingName = pending
    ? `${pending.screening.movie?.title ?? "Película eliminada"} (${formatShortDateTime(pending.screening.startsAt)} hs, ${pending.screening.room})`
    : "";

  return (
    <section className="flex flex-col gap-6">
      <h2 className="font-serif text-3xl font-medium text-cafe">Panel de administración: funciones</h2>

      <ScreeningForm
        screening={editing}
        movies={movies?.data ?? []}
        onSave={handleSave}
        onCancel={() => setEditing(null)}
      />

      {seatsOf && <SeatEditor key={seatsOf._id} screening={seatsOf} onClose={() => setSeatsOf(null)} />}

      <label className="flex w-fit flex-col gap-1 text-sm text-cafe">
        Estado
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as Status);
            setPage(1);
          }}
          className="rounded border border-sand bg-lino px-3 py-2 text-sm"
        >
          {(Object.keys(STATUS_LABELS) as Status[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </label>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {getErrorMessage(error)}
        </p>
      )}

      <ScreeningTable
        screenings={data?.data ?? []}
        onEdit={(screening) => {
          setSeatsOf(null);
          setEditing(screening);
        }}
        onSeats={(screening) => {
          setEditing(null);
          setSeatsOf(screening);
        }}
        onDeactivate={(screening) => askDelete(screening, false)}
        onReactivate={(screening) => setScreeningActive({ id: screening._id, active: true })}
        onHardDelete={(screening) => askDelete(screening, true)}
      />

      {data && (
        <Pagination
          page={data.meta.page}
          totalPages={data.meta.totalPages}
          total={data.meta.total}
          onPageChange={setPage}
          label="funciones"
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
              Se va a borrar la función <strong>{pendingName}</strong> de la base de datos. Esta acción no se puede
              deshacer.
            </>
          ) : (
            <>
              La función <strong>{pendingName}</strong> va a dejar de verse en la cartelera. Podés reactivarla cuando
              quieras desde este panel.
            </>
          )
        }
        onConfirm={confirmDelete}
        onCancel={closeModal}
      />
    </section>
  );
};
