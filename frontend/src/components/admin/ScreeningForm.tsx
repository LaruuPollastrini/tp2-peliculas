// Formulario de alta / edicion de funciones con React Hook Form + Zod.
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { getErrorMessage } from "../../lib/api";
import { MAX_ROWS, MAX_SEATS_PER_ROW } from "../../lib/seats";
import {
  emptyScreening,
  newScreeningSchema,
  screeningSchema,
  toScreeningFormValues,
  type ScreeningFormValues,
} from "../../schemas/screening.schema";
import { FORMATS, type Screening } from "../../types/screening";
import type { Movie } from "../../types/movie";

interface ScreeningFormProps {
  screening: Screening | null; // null = alta; una funcion = edicion
  movies: Movie[];
  onSave: (values: ScreeningFormValues) => Promise<void>;
  onCancel: () => void;
}

const inputClass = "rounded border border-sand px-3 py-2 aria-invalid:border-red-500";
const labelClass = "flex flex-col gap-1 text-sm text-cafe";

const FieldError = ({ message }: { message?: string }) =>
  message ? <span className="text-xs text-red-600">{message}</span> : null;

export const ScreeningForm = ({ screening, movies, onSave, onCancel }: ScreeningFormProps) => {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ScreeningFormValues>({
    resolver: zodResolver(screening ? screeningSchema : newScreeningSchema),
    values: screening ? toScreeningFormValues(screening) : emptyScreening,
  });

  const onSubmit = async (values: ScreeningFormValues) => {
    try {
      await onSave(values);
      reset(emptyScreening);
    } catch (err) {
      // Errores del backend (400: pelicula inexistente, asientos fuera de la sala...).
      setError("root.server", { message: getErrorMessage(err) });
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-3 rounded-md border border-sand bg-lino p-6"
    >
      <h3 className="font-serif text-2xl font-medium text-cafe">
        {screening ? `Editando función de "${screening.movie?.title ?? "película eliminada"}"` : "Nueva función"}
      </h3>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className={labelClass}>
          Película
          <select aria-invalid={!!errors.movie} {...register("movie")} className={`${inputClass} bg-lino`}>
            <option value="">Elegí una película</option>
            {movies.map((movie) => (
              <option key={movie._id} value={movie._id}>
                {movie.title}
              </option>
            ))}
          </select>
          <FieldError message={errors.movie?.message} />
        </label>

        <label className={labelClass}>
          Sala
          <input type="text" placeholder="Sala 2" aria-invalid={!!errors.room} {...register("room")} className={inputClass} />
          <FieldError message={errors.room?.message} />
        </label>

        <label className={labelClass}>
          Fecha y hora
          <input type="datetime-local" aria-invalid={!!errors.startsAt} {...register("startsAt")} className={inputClass} />
          <FieldError message={errors.startsAt?.message} />
        </label>

        <label className={labelClass}>
          Precio
          <input
            type="number"
            min={0}
            step={100}
            aria-invalid={!!errors.price}
            {...register("price", { valueAsNumber: true })}
            className={inputClass}
          />
          <FieldError message={errors.price?.message} />
        </label>

        <label className={labelClass}>
          Formato
          <select aria-invalid={!!errors.format} {...register("format")} className={`${inputClass} bg-lino`}>
            {FORMATS.map((format) => (
              <option key={format} value={format}>
                {format}
              </option>
            ))}
          </select>
          <FieldError message={errors.format?.message} />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className={labelClass}>
            Filas (máx. {MAX_ROWS})
            <input
              type="number"
              min={1}
              max={MAX_ROWS}
              aria-invalid={!!errors.rows}
              {...register("rows", { valueAsNumber: true })}
              className={inputClass}
            />
            <FieldError message={errors.rows?.message} />
          </label>
          <label className={labelClass}>
            Asientos por fila (máx. {MAX_SEATS_PER_ROW})
            <input
              type="number"
              min={1}
              max={MAX_SEATS_PER_ROW}
              aria-invalid={!!errors.seatsPerRow}
              {...register("seatsPerRow", { valueAsNumber: true })}
              className={inputClass}
            />
            <FieldError message={errors.seatsPerRow?.message} />
          </label>
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-cafe">
        <input type="checkbox" {...register("subtitled")} />
        Subtitulada
      </label>

      {errors.root?.server && (
        <p role="alert" className="text-sm text-red-600">
          {errors.root.server.message}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded bg-cafe px-4 py-2 font-medium text-lino transition hover:bg-cafe-soft disabled:opacity-50"
        >
          {isSubmitting ? "Guardando..." : screening ? "Guardar cambios" : "Crear función"}
        </button>
        {screening && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded border border-sand px-4 py-2 text-cafe hover:bg-sand-soft"
          >
            Cancelar edición
          </button>
        )}
      </div>
    </form>
  );
};
