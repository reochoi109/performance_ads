import { TableCell, TableSortLabel } from '@mui/material';
import { insightMetricLabels } from '../metrics.js';

export default function MetricHeadings({ sort, onSort }) {
  return Object.entries(insightMetricLabels).map(([key, label]) => {
    const active = sort?.key === key;
    const direction = active ? sort.direction : 'desc';
    return <TableCell key={key} align="right" sortDirection={active ? direction : false}>
      <TableSortLabel active={active} direction={direction} onClick={() => onSort(key)}>{label}</TableSortLabel>
    </TableCell>;
  });
}
