import { useState } from 'react';
import { Box, Chip, Paper, Stack, Typography } from '@mui/material';
import { LineChart } from '@mui/x-charts/LineChart';
import { analyticsLabels, analyticsValue, forecastFor, peakFor } from '../../domains/reporting/analytics.js';
import SelectField from '../../shared/ui/select-field.js';

const chartMetrics = Object.fromEntries(['spend', 'bookings', 'clicks', 'ctr', 'cost', 'roas', 'reach', 'frequency'].map(key => [key, analyticsLabels[key]]));

export default function TrendChart({ report }) {
  const [metric, setMetric] = useState('spend');
  const [day, setDay] = useState(null);
  const observed = new Map(report.points.map(point => [point.date, point[metric] ?? null]));
  const forecast = forecastFor(report.points, metric, report.today);
  const estimate = new Map(forecast.map(point => [point.date, point[metric]]));
  const dates = [...new Set([...observed.keys(), ...estimate.keys()])];
  const peak = peakFor(report.points, metric);
  const selectedDay = observed.has(day) && observed.get(day) != null ? day : null;
  const last = report.points.findLast(point => point[metric] != null);
  const format = value => analyticsValue(metric, value, report.currency);
  const series = [
    { id: 'actual', label: '실측', data: dates.map(date => observed.get(date) ?? null), color: '#1755d1',
      showMark: ({ index }) => dates[index] === peak?.date || dates[index] === selectedDay, valueFormatter: format },
    ...(forecast.length ? [{ id: 'forecast', label: '예측', data: dates.map(date => estimate.get(date) ?? null),
      color: '#7a589a', showMark: false, valueFormatter: format }] : []),
  ];

  return <Paper component="section" variant="outlined" sx={{ p: { xs: 1.5, sm: 2.5 }, minWidth: 0 }}>
    <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', gap: 1.5, alignItems: { sm: 'center' } }}>
      <Typography variant="h2" component="h2">일별 추이와 최고점</Typography>
      <SelectField size="small" label="그래프 지표" value={metric} choices={chartMetrics} onChange={event => {
        setMetric(event.target.value); setDay(null);
      }} sx={{ minWidth: 155 }} />
    </Stack>
    {peak ? <>
      <LineChart height={285} title={`${analyticsLabels[metric]} 일별 실측과 예측`}
        xAxis={[{ scaleType: 'point', data: dates, valueFormatter: (date, context) => context.location === 'tick' ? date.slice(5) : date,
          tickLabelInterval: (_, index) => index % Math.max(1, Math.ceil(dates.length / 5)) === 0 }]}
        yAxis={[{ min: 0, width: 55, valueFormatter: value => Intl.NumberFormat('ko-KR', { notation: 'compact', maximumFractionDigits: 1 }).format(value) }]}
        series={series} grid={{ horizontal: true }} margin={{ left: 4, right: 15, top: 10 }}
        onAxisClick={(_, item) => { if (item && dates[item.dataIndex]) setDay(dates[item.dataIndex]); }}
        sx={{ '& path[data-series="forecast"]': { strokeDasharray: '5 5' } }} />
      <Stack direction="row" useFlexGap spacing={.75} sx={{ flexWrap: 'wrap' }}>
        <Chip size="small" color="primary" variant="outlined" label={`최고점 ${peak.date} · ${format(peak[metric])}`} />
        {last && <Chip size="small" variant="outlined" label={`최근 실측 ${last.date} · ${format(last[metric])}`} />}
        {selectedDay && <Chip size="small" variant="outlined" label={`선택 ${selectedDay} · ${format(observed.get(selectedDay))}`} onDelete={() => setDay(null)} />}
      </Stack>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
        {forecast.length ? '예측은 어제까지 7일간의 일평균을 향후 7일에 적용합니다. 운영 변경이나 계절성은 반영되지 않습니다.' :
          '예측은 최근 7일 연속 실측이 있는 지출, 예약, 링크 클릭에 표시됩니다.'}
      </Typography>
    </> : <Box sx={{ py: 5 }}><Typography variant="body2" color="text.secondary">선택한 지표에 일별 실측값이 없습니다.</Typography></Box>}
  </Paper>;
}
