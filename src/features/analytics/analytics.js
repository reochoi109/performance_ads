'use client';

import { useEffect, useState } from 'react';
import { Alert, Box, Chip, LinearProgress, Paper, Stack, Typography } from '@mui/material';
import api from '../../domains/advertising/client.js';
import { analyticsLabels, analyticsValue, periodChange } from '../../domains/reporting/analytics.js';
import ReportPeriod from '../../domains/reporting/ui/report-period.js';
import RetryAlert from '../../shared/ui/retry-alert.js';
import AccountWorkspace from '../dashboard/account-workspace.js';
import TrendChart from './trend-chart.js';
import ConversionFlow from './conversion-flow.js';
import Breakdown from './breakdown.js';
import Scenario from './scenario.js';

const cards = ['spend', 'bookings', 'cost', 'roas'];
const supporting = ['impressions', 'reach', 'frequency', 'clicks', 'ctr', 'cpc', 'cpm', 'purchaseValue'];

export default function Analytics() {
  return <AccountWorkspace section="analytics">{({ account }) => <AnalyticsView key={account} account={account} />}</AccountWorkspace>;
}

function AnalyticsView({ account }) {
  const [range, setRange] = useState({ period: 'last_30d' });
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const queryKey = JSON.stringify([range, revision]);
  const currentResult = result?.key === queryKey ? result : null;
  const report = currentResult?.data;
  const error = currentResult?.error;

  useEffect(() => {
    let active = true;
    api({ kind: 'analytics', accountId: account, ...range, ...(revision ? { fresh: '1' } : {}) })
      .then(data => { if (active) setResult({ key: queryKey, data }); })
      .catch(failure => { if (active) setResult({ key: queryKey, error: failure.message }); });
    return () => { active = false; };
  }, [account, range, revision, queryKey]);

  return <Stack spacing={2.5}>
    <Stack direction={{ xs: 'column', md: 'row' }} sx={{ gap: 2, alignItems: { md: 'center' }, justifyContent: 'space-between' }}>
      <Stack spacing={.75}>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
          <Typography variant="h1" component="h1">성과 분석</Typography>
          <Chip label="Meta Ads" size="small" variant="outlined" sx={{ color: 'primary.dark' }} />
        </Stack>
        {report && <Typography variant="body2" color="text.secondary">
          {report.window.since} ~ {report.window.until}{report.timeZone ? ` · ${report.timeZone}` : ''}
        </Typography>}
      </Stack>
      <ReportPeriod value={range} onChange={value => { setRevision(0); setRange(value); }} dateStart={report?.window.since} dateEnd={report?.window.until} />
    </Stack>
    {!currentResult && <LinearProgress aria-label="성과 분석 조회 중" />}
    {error && <RetryAlert error={error} onRetry={() => setRevision(value => value + 1)} />}
    {report && report.window.until === report.today && <Alert severity="info">오늘 데이터는 광고 계정 시간대 기준으로 집계 중입니다.</Alert>}
    {report && <>
      {!report.totals && <Alert severity="info">선택한 기간에 Meta에서 광고 성과를 반환하지 않았습니다.</Alert>}
      <Stack spacing={.75}>
        <Box component="section" aria-label="주요 성과" sx={{ display: 'grid', gridTemplateColumns: {
          xs: 'repeat(2,minmax(0,1fr))', lg: 'repeat(4,minmax(0,1fr))' }, gap: { xs: 1, md: 1.5 } }}>
          {cards.map(metric => {
            const value = report.totals?.[metric];
            const prior = report.previous?.[metric];
            const change = periodChange(value, prior);
            return <Paper key={metric} variant="outlined" sx={{ p: { xs: 1.25, sm: 2 }, minWidth: 0 }}>
              <Stack spacing={.5}>
                <Typography variant="body2" color="text.secondary">{analyticsLabels[metric]}</Typography>
                <Typography sx={{ fontSize: 'clamp(1.05rem, 2.8vw, 1.8rem)', fontWeight: 800, lineHeight: 1.2,
                  letterSpacing: '-.035em', fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere' }}>{analyticsValue(metric, value, report.currency)}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {change == null ? (prior === 0 ? '직전 기간 0 · 증감률 없음' : '직전 기간 증감률 없음') : `직전 기간 ${change >= 0 ? '+' : ''}${change.toFixed(1)}%`}
                </Typography>
              </Stack>
            </Paper>;
          })}
        </Box>
        <Typography variant="caption" color="text.secondary">
          비교 기간 {report.window.previous.since} ~ {report.window.previous.until} · 웹 구매 가치가 있어야 ROAS를 확인할 수 있습니다.
        </Typography>
      </Stack>
      <TrendChart report={report} />
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0,1fr)', xl: 'minmax(0,1.4fr) minmax(0,1fr)' } }}>
        <ConversionFlow totals={report.totals} />
        <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2.5 } }}>
          <Typography variant="h2" component="h2" sx={{ mb: 1.5 }}>게재와 클릭 지표</Typography>
          <Box component="dl" sx={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0, 1fr))', m: 0, gap: 1.25 }}>
            {supporting.map(key => <Box key={key} sx={{ minWidth: 0, p: 1, bgcolor: 'action.hover', borderRadius: 1.5 }}>
              <Typography component="dt" variant="caption" color="text.secondary">{analyticsLabels[key]}</Typography>
              <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 750, overflowWrap: 'anywhere' }}>{analyticsValue(key, report.totals?.[key], report.currency)}</Typography>
            </Box>)}
          </Box>
        </Paper>
      </Box>
      <Breakdown account={account} range={range} currency={report.currency} />
      <Scenario currency={report.currency} historicalCost={report.totals?.cost} />
    </>}
  </Stack>;
}
