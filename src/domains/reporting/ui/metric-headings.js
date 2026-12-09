import { TableCell, TableSortLabel } from '@mui/material';
import { insightMetricLabels } from '../metrics.js';

export const metricColumnWidths = { spend: 96, bookings: 113, cost: 104, reach: 68, impressions: 68, frequency: 68 };

export default function MetricHeadings({ sort, onSort, columns = Object.keys(insightMetricLabels) }) {
  return columns.map(key => {
    const active = sort?.key === key;
    const direction = active ? sort.direction : 'desc';
    return <TableCell key={key} scope="col" align="right" sortDirection={active ? direction : false} sx={{ px: 1.25, whiteSpace: 'nowrap' }}>
      <TableSortLabel active={active} direction={direction} onClick={() => onSort(key)}
        sx={{ fontSize: '.8125rem', whiteSpace: 'nowrap', '& .MuiTableSortLabel-icon': { fontSize: 14, ml: .375, mr: 0, flexShrink: 0 } }}>
        {insightMetricLabels[key]}
      </TableSortLabel>
    </TableCell>;
  });
}
