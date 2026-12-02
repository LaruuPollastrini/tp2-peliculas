// Si la URL pide una pagina que no existe (ej: ?page=9 con 3 paginas, o despues de borrar la ultima
// pelicula de la ultima pagina), lleva a la ultima pagina valida en vez de mostrar una lista vacia.
import { useEffect } from "react";

export const usePageGuard = (
  page: number,
  totalPages: number | undefined,
  setPage: (page: number, options?: { replace?: boolean }) => void
) => {
  useEffect(() => {
    if (totalPages !== undefined && totalPages > 0 && page > totalPages) {
      setPage(totalPages, { replace: true });
    }
  }, [page, totalPages, setPage]);
};
