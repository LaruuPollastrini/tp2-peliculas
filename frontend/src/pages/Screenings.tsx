// Ruta publica "/funciones": cartelera. Filtros por pelicula y formato, y paginacion (?page=&limit=).
// Los filtros viven en la URL: F5 o un link compartido muestran la misma cartelera.
import { useSearchParams } from "react-router";
import { getErrorMessage } from "../lib/api";
import { useGetMoviesQuery, useGetScreeningsQuery } from "../store/api";
import { FORMATS, type Format } from "../types/screening";
import { ScreeningCard } from "../components/ScreeningCard";
import { Pagination } from "../components/Pagination";

export const Screenings = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const movie = searchParams.get("movie") ?? "";
  const format = FORMATS.find((f) => f === searchParams.get("format"));

  const { data, isFetching, error } = useGetScreeningsQuery({
    page,
    limit: 12,
    movie: movie || undefined,
    format,
  });
  // Para el selector de peliculas (solo activas: las mismas que muestra el catalogo).
  const { data: movies } = useGetMoviesQuery({ limit: 50, sortBy: "title", sortOrder: "asc" });

  const setFilter = (key: "movie" | "format", value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("page"); // al cambiar un filtro se vuelve a la pagina 1
    setSearchParams(params);
  };

  const setPage = (next: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", String(next));
    setSearchParams(params);
  };

  const screenings = data?.data ?? [];
  const selectClass = "rounded border border-sand bg-lino px-3 py-2 text-sm";

  return (
    <section className="flex flex-col gap-6">
      <div>
        <h2 className="font-serif text-5xl font-medium text-cafe">Cartelera</h2>
        <p className="mt-2 text-topo">Elegí una función para ver los asientos libres.</p>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-md border border-sand bg-lino p-4">
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-sm text-cafe">
          Película
          <select value={movie} onChange={(e) => setFilter("movie", e.target.value)} className={selectClass}>
            <option value="">Todas</option>
            {movies?.data.map((m) => (
              <option key={m._id} value={m._id}>
                {m.title}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm text-cafe">
          Formato
          <select value={format ?? ""} onChange={(e) => setFilter("format", e.target.value as Format | "")} className={selectClass}>
            <option value="">Todos</option>
            {FORMATS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && <p className="text-red-600">No se pudieron cargar las funciones: {getErrorMessage(error)}</p>}
      {!error && !data && isFetching && <p className="text-topo">Cargando funciones...</p>}
      {data && screenings.length === 0 && <p className="text-topo">No hay funciones para mostrar.</p>}

      {screenings.length > 0 && (
        <div className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${isFetching ? "opacity-60" : ""}`}>
          {screenings.map((screening) => (
            <ScreeningCard key={screening._id} screening={screening} />
          ))}
        </div>
      )}

      {data && (
        <Pagination
          page={data.meta.page}
          totalPages={data.meta.totalPages}
          total={data.meta.total}
          onPageChange={setPage}
          label="funciones"
        />
      )}
    </section>
  );
};
