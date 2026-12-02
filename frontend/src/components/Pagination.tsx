// Paginacion de los listados (?page=&limit=). La usan el catalogo, el panel admin y la cartelera.
//   - Numeros de pagina con "…" cuando hay muchas: 1 … 4 5 6 … 12
//   - Anterior / Siguiente
//   - Opcional: selector de "resultados por pagina" (si se pasa onLimitChange)
interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
  label?: string; // que se cuenta: "películas", "funciones"...
  limit?: number;
  limitOptions?: readonly number[];
  onLimitChange?: (limit: number) => void;
}

// Paginas a mostrar: siempre la primera, la ultima y las vecinas de la actual. null = "…".
const pageItems = (page: number, totalPages: number): (number | null)[] => {
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const items: (number | null)[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) items.push(p - sorted[i - 1] === 2 ? p - 1 : null);
    items.push(p);
  });
  return items;
};

const buttonClass =
  "min-w-9 rounded border border-sand px-3 py-1.5 text-sm text-cafe hover:bg-sand-soft disabled:cursor-not-allowed disabled:opacity-40";

export const Pagination = ({
  page,
  totalPages,
  total,
  onPageChange,
  label = "películas",
  limit,
  limitOptions,
  onLimitChange,
}: PaginationProps) => {
  const limitSelect =
    onLimitChange && limit && limitOptions ? (
      <label className="flex items-center gap-2 text-sm text-topo">
        Mostrar
        <select
          value={limit}
          onChange={(e) => onLimitChange(Number(e.target.value))}
          className="rounded border border-sand bg-lino px-2 py-1 text-cafe"
        >
          {limitOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        por página
      </label>
    ) : null;

  if (totalPages <= 1) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-4">
        <p className="text-sm text-topo">
          {total} {label}
        </p>
        {total > 0 && limitSelect}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <nav aria-label="Paginación" className="flex flex-wrap items-center justify-center gap-1.5">
        <button type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)} className={buttonClass}>
          Anterior
        </button>
        {pageItems(page, totalPages).map((item, i) =>
          item === null ? (
            <span key={`gap-${i}`} className="px-1 text-topo" aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-current={item === page ? "page" : undefined}
              aria-label={`Página ${item}`}
              className={`${buttonClass} aria-[current=page]:border-cafe aria-[current=page]:bg-cafe aria-[current=page]:text-lino`}
            >
              {item}
            </button>
          )
        )}
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className={buttonClass}
        >
          Siguiente
        </button>
      </nav>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <p className="text-sm text-topo">
          Página {page} de {totalPages} ({total} {label})
        </p>
        {limitSelect}
      </div>
    </div>
  );
};
