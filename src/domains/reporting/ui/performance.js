import { useEffect, useRef, useState } from 'react';
import {
  Box, Button, LinearProgress, Paper, Stack, Table, TableBody, TableCell, TableContainer,
  TableFooter, TableHead, TableRow, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material';
import { insightMetricLabels as metrics } from '../metrics.js';
import { formatInsight, nextMetricSort, sortByMetric } from '../presentation.js';
import RetryAlert from '../../../shared/ui/retry-alert.js';
import MetricHeadings, { metricColumnWidths } from './metric-headings.js';
import MetricValues from './metric-values.js';
import ReportPeriod from './report-period.js';

const initialSort = { key: 'spend', direction: 'desc' };

export default function Performance({ load, kind, selectedId, onSelect, initialRange }) {
  const [level, setLevel] = useState(kind === 'ads' ? 'ad' : 'adset');
  const [range, setRange] = useState(initialRange || { period: 'last_30d' });
  const [sort, setSort] = useState(initialSort);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const serial = useRef(0);
  const { period: activePeriod, since, until } = range;

  async function request(after) {
    const seq = ++serial.current;
    setError('');
    if (!activePeriod) { setReport(null); setLoading(false); return; }
    setLoading(true);
    if (!after) setReport(null);
    try {
      const next = await load({ level, period: activePeriod, ...(since ? { since, until } : {}), ...(after ? { after } : {}) });
      if (seq !== serial.current) return;
      setReport(previous => after && previous ? {
        ...previous, ...next, rows: [...new Map([...previous.rows, ...next.rows].map(row => [row.id, row])).values()],
      } : next);
    } catch (failure) { if (seq === serial.current) setError(failure.message); }
    finally { if (seq === serial.current) setLoading(false); }
  }

  useEffect(() => {
    request();
    return () => { serial.current++; };
  }, [load, level, activePeriod, since, until]);

  const shown = sortByMetric(report?.rows || [], sort);
  const bookings = shown.reduce((sum, row) => sum + row.bookings, 0);
  const spend = shown.every(row => row.spend != null) ? shown.reduce((sum, row) => sum + row.spend, 0) : null;
  const totalCost = bookings > 0 && spend != null ? spend / bookings : null;
  const impressions = shown.every(row => row.impressions != null) ? shown.reduce((sum, row) => sum + row.impressions, 0) : null;
  const totals = { spend, bookings, cost: totalCost, impressions };
  const cell = (key, value) => formatInsight(key, value, report?.currency);

  return <Stack spacing={2}>
    <Stack direction={{ xs: 'column', md: 'row' }} sx={{ gap: 2, justifyContent: 'space-between', alignItems: { md: 'center' } }}>
      <Box>
        <Typography component="h2" variant="h2">성과 비교</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>
          {kind === 'campaigns' ? '이 캠페인' : kind === 'adsets' ? '이 광고 세트' : '이 광고가 속한 광고 세트'} · 웹사이트 예약 기준
        </Typography>
      </Box>
      <ReportPeriod value={range} onChange={setRange} dateStart={report?.dateStart} dateEnd={report?.dateEnd} />
    </Stack>

    <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ p: 1.5, gap: 1, justifyContent: 'space-between', alignItems: { sm: 'center' } }}>
        <ToggleButtonGroup exclusive size="small" value={level} aria-label="비교 단위" onChange={(_, value) => { if (value) setLevel(value); }}>
          <ToggleButton value="adset" sx={{ textTransform: 'none' }}>광고 세트</ToggleButton>
          <ToggleButton value="ad" sx={{ textTransform: 'none' }}>광고</ToggleButton>
        </ToggleButtonGroup>
        {report?.dateStart && <Typography variant="body2" color="text.secondary">{report.dateStart} ~ {report.dateEnd}</Typography>}
      </Stack>
      {loading && <LinearProgress aria-label="성과 조회 중" />}
      {error && <RetryAlert error={error} onRetry={() => request(report?.after)} />}
      <TableContainer tabIndex={0} role="region" aria-label="광고 성과 비교 스크롤 영역" sx={{ display: { xs: 'none', md: 'block' } }}>
        <Table size="small" aria-label="광고 성과 비교" sx={{ minWidth: 760, tableLayout: 'fixed',
          '& .MuiTableCell-root': { fontVariantNumeric: 'tabular-nums', px: 1.25 }, '& .MuiTableCell-head': { whiteSpace: 'nowrap' } }}>
          <colgroup><col />{Object.keys(metrics).map(key => <col key={key} style={{ width: metricColumnWidths[key] }} />)}</colgroup>
          <TableHead><TableRow>
            <TableCell>{level === 'ad' ? '광고' : '광고 세트'}</TableCell>
            <MetricHeadings sort={sort} onSort={key => setSort(previous => nextMetricSort(previous, key))} />
          </TableRow></TableHead>
          <TableBody>
            {shown.map(row => <TableRow hover key={row.id} selected={row.id === selectedId}>
              <TableCell component="th" scope="row">
                <Button size="small" disabled={row.id === selectedId} onClick={() => onSelect(row.id, level, range)}
                  sx={{ minHeight: 0, minWidth: 0, px: 0, textAlign: 'left', overflowWrap: 'anywhere', '&.Mui-disabled': { color: 'text.primary' } }}>{row.name}</Button>
                {level === 'ad' && row.adsetName && <Typography variant="caption" display="block" color="text.secondary">{row.adsetName}</Typography>}
              </TableCell>
              {Object.keys(metrics).map(key => <TableCell key={key} align="right">{cell(key, row[key])}</TableCell>)}
            </TableRow>)}
            {!shown.length && !loading && !error && <TableRow><TableCell colSpan={Object.keys(metrics).length + 1} sx={{ py: 3, color: 'text.secondary' }}>
              {activePeriod ? '선택한 기간에 조회된 성과가 없습니다.' : '시작일과 종료일을 선택하고 적용하세요.'}
            </TableCell></TableRow>}
          </TableBody>
          {!!shown.length && <TableFooter><TableRow sx={{ '& .MuiTableCell-root': { color: 'text.primary', fontSize: '.875rem', fontWeight: 750 } }}>
            <TableCell>{report.after ? '표시된 항목 합계' : '합계'} · {shown.length}개</TableCell>
            {Object.keys(metrics).map(key => <TableCell key={key} align="right">{cell(key, totals[key])}</TableCell>)}
          </TableRow></TableFooter>}
        </Table>
      </TableContainer>
      <Stack spacing={1} sx={{ display: { xs: 'flex', md: 'none' }, p: 1 }}>
        {shown.map(row => <Paper key={row.id} variant="outlined" sx={{ p: 1.125 }}>
          <Button size="small" disabled={row.id === selectedId} onClick={() => onSelect(row.id, level, range)}
            sx={{ justifyContent: 'flex-start', textAlign: 'left', wordBreak: 'break-word', '&.Mui-disabled': { color: 'text.primary' } }}>{row.name}</Button>
          {level === 'ad' && row.adsetName && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', px: 1, mb: .5 }}>{row.adsetName}</Typography>}
          <MetricValues columns={Object.keys(metrics)} values={row} currency={report?.currency} />
        </Paper>)}
        {!!shown.length && <Box><Typography variant="subtitle2" sx={{ mb: 1 }}>{report.after ? '표시된 항목 합계' : '합계'} · {shown.length}개</Typography>
          <MetricValues columns={Object.keys(totals)} values={totals} currency={report?.currency} /></Box>}
        {!shown.length && !loading && !error && <Typography color="text.secondary" variant="body2">선택한 기간에 조회된 성과가 없습니다.</Typography>}
      </Stack>
      {report?.after && <Box sx={{ p: 1.5, textAlign: 'center' }}><Button onClick={() => request(report.after)} disabled={loading}>더 보기</Button></Box>}
    </Paper>
    <Typography variant="caption" color="text.secondary">예약당 비용은 지출 금액을 웹사이트 예약 수로 나눈 값입니다. 도달과 빈도는 행별 수치만 표시합니다.</Typography>
  </Stack>;
}
