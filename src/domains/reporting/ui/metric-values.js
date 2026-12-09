import { Box, Typography } from '@mui/material';
import { insightMetricLabels } from '../metrics.js';
import { formatInsight } from '../presentation.js';

export default function MetricValues({ columns, values, currency }) {
  if (!columns.length) return null;
  return <Box component="dl" sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 86px), 1fr))',
    gap: 1, m: 0, p: 1.25, borderRadius: 2, bgcolor: 'action.hover', minWidth: 0 }}>
    {columns.map(key => <Box key={key} sx={{ minWidth: 0 }}>
      <Typography component="dt" variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>{insightMetricLabels[key]}</Typography>
      <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 700, fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere' }}>
        {formatInsight(key, values?.[key], currency)}
      </Typography>
    </Box>)}
  </Box>;
}
