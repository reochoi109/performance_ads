import { useState } from 'react';
import { Box, Paper, Stack, TextField, Typography } from '@mui/material';
import { analyticsValue, forecastScenario } from '../../domains/reporting/analytics.js';

export default function Scenario({ currency, historicalCost }) {
  const [budget, setBudget] = useState('');
  const [cost, setCost] = useState(historicalCost > 0 ? String(Math.round(historicalCost * 100) / 100) : '');
  const [value, setValue] = useState('');
  const result = forecastScenario({ budget, cost, value });
  const display = (key, number) => analyticsValue(key, number, currency);
  return <Paper component="section" variant="outlined" sx={{ p: { xs: 1.5, sm: 2.5 } }}>
    <Stack spacing={1.5}>
      <Typography variant="h2" component="h2">7일 예산 시나리오</Typography>
      <Typography color="text.secondary" variant="body2">예산과 예약당 비용을 가정해 다음 7일의 예상 예약 수를 비교합니다. 입력값은 Meta에 전송되지 않습니다.</Typography>
      <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3,minmax(0,1fr))' } }}>
        <TextField size="small" label={`일 예산${currency ? ` (${currency})` : ''}`} type="number" value={budget}
          onChange={event => setBudget(event.target.value)} slotProps={{ htmlInput: { min: 0, step: 'any' } }} />
        <TextField size="small" label="예약당 비용 가정" type="number" value={cost}
          onChange={event => setCost(event.target.value)} slotProps={{ htmlInput: { min: 0, step: 'any' } }} />
        <TextField size="small" label="예약당 매출 가정 (선택)" type="number" value={value}
          onChange={event => setValue(event.target.value)} slotProps={{ htmlInput: { min: 0, step: 'any' } }} />
      </Box>
      <Box component="dl" sx={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', m: 0, gap: 1 }}>
        {[
          ['spend', '7일 광고비', result?.spend],
          ['bookings', '예상 예약', result?.bookings],
          ['roas', '가정 ROAS', result?.roas],
        ].map(([key, label, number]) => <Box key={key} sx={{ p: 1, minWidth: 0, bgcolor: 'action.hover', borderRadius: 2 }}>
          <Typography component="dt" variant="caption" color="text.secondary">{label}</Typography>
          <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 750, overflowWrap: 'anywhere' }}>{display(key, number)}</Typography>
        </Box>)}
      </Box>
      <Typography variant="caption" color="text.secondary">예약당 비용이 일정하다고 가정합니다. 매출과 ROAS는 입력한 예약당 매출을 기준으로 계산한 시나리오입니다.</Typography>
    </Stack>
  </Paper>;
}
