import { useState, type ChangeEvent } from 'react';

export const PAGE_SIZES = [10, 25, 50];

export interface Pager {
  count: number;
  page: number;
  rowsPerPage: number;
  onPageChange: (event: unknown, page: number) => void;
  onRowsPerPageChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
}

/**
 * Paginación en el cliente de las filas de una tabla. Vuelve a la primera página cuando cambia `resetKey` (búsqueda,
 * filtros) y se ajusta a la última si la lista se acorta (datos que se recargan).
 */
export function usePagination<T>(rows: readonly T[], resetKey: string | number = '') {
  const [state, setState] = useState({ key: resetKey, page: 0 });
  const [rowsPerPage, setRowsPerPage] = useState(PAGE_SIZES[0]);
  const lastPage = Math.max(0, Math.ceil(rows.length / rowsPerPage) - 1);
  const page = Math.min(state.key === resetKey ? state.page : 0, lastPage);
  const pager: Pager = {
    count: rows.length,
    page,
    rowsPerPage,
    onPageChange: (_, next) => setState({ key: resetKey, page: next }),
    onRowsPerPageChange: e => {
      setRowsPerPage(Number(e.target.value));
      setState({ key: resetKey, page: 0 });
    },
  };
  return { pageRows: rows.slice(page * rowsPerPage, (page + 1) * rowsPerPage), pager };
}
