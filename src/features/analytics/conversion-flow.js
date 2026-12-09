import { Box, LinearProgress, Paper, Stack, Typography } from '@mui/material';
import { analyticsLabels, analyticsValue } from '../../domains/reporting/analytics.js';

const steps = ['impressions', 'clicks', 'landingViews', 'bookings'];

export default function ConversionFlow({ totals }) {
  const largest = Math.max(1, ...steps.map(key => totals?.[key] ?? 0));
  return <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2.5 } }}>
    <Typography variant="h2" component="h2" sx={{ mb: 1.5 }}>노출에서 예약까지</Typography>
    <Stack component="ol" spacing={1.25} sx={{ p: 0, m: 0, listStyle: 'none' }}>
      {steps.map((key, index) => {
        const count = totals?.[key];
        const previous = totals?.[steps[index - 1]];
        return <Box component="li" key={key}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1 }}>
            <Typography variant="body2">{analyticsLabels[key]}</Typography>
            <Typography variant="body2" sx={{ fontWeight: 750, fontVariantNumeric: 'tabular-nums' }}>{analyticsValue(key, count)}</Typography>
          </Stack>
          {count != null && <LinearProgress variant="determinate" value={100 * count / largest}
            aria-label={`${analyticsLabels[key]} 규모`} sx={{ mt: .5, borderRadius: 3, height: 7 }} />}
          {previous > 0 && count != null && <Typography variant="caption" color="text.secondary">직전 단계 대비 {analyticsValue('ctr', 100 * count / previous)}</Typography>}
        </Box>;
      })}
    </Stack>
    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
      Meta가 집계한 단계별 수치입니다. 기여 기간과 반복 이벤트의 영향으로 동일 사용자의 이동 경로와 다를 수 있습니다.
    </Typography>
  </Paper>;
}
