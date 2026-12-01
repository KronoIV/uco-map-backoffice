import { TablePagination } from '@mui/material';
import { PAGE_SIZES, type Pager } from '../hooks/usePagination';

/** Pie de paginación de las tablas (los textos en español vienen del tema). Sin filas no se muestra. */
export default function TablePager(props: Pager) {
  if (props.count === 0) return null;
  return <TablePagination component="div" rowsPerPageOptions={PAGE_SIZES} {...props} />;
}
