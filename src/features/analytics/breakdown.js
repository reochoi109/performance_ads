import { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, LinearProgress, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import api from '../../domains/advertising/client.js';
import { analyticsLabels, analyticsValue, breakdownLabels } from '../../domains/reporting/analytics.js';
import SelectField from '../../shared/ui/select-field.js';
import RetryAlert from '../../shared/ui/retry-alert.js';

const keys = ['spend', 'impressions', 'clicks', 'ctr', 'bookings', 'cost'];
const friendly = { facebook: 'Facebook', instagram: 'Instagram', threads: 'Threads', messenger: 'Messenger', audience_network: 'Audience Network',
  BOOK_NOW: '예약하기', LEARN_MORE: '더 알아보기', SHOP_NOW: '지금 구매하기', SIGN_UP: '가입하기', NO_BUTTON: '버튼 없음', CONTACT_US: '문의하기' };

export default function Breakdown({ account, range, currency }) {
  const [dimension, setDimension] = useState('publisher_platform');
  const [state, setState] = useState(null);
  const serial = useRef(0);
  const key = JSON.stringify([account, range, dimension]);
  const result = state?.key === key ? state : null;
  const rows = [...(result?.data?.rows || [])].sort((a, b) => (b.spend ?? -1) - (a.spend ?? -1));

  async function load(after) {
    const request = ++serial.current;
    setState(previous => ({ key, loading: true, data: after && previous?.key === key ? previous.data : null }));
    try {
      const data = await api({ kind: 'analytics-breakdown', accountId: account, ...range, dimension, ...(after ? { after } : {}) });
      if (serial.current === request) setState(previous => ({ key, data: after ? {
        ...data, rows: [...new Map([...(previous.data?.rows || []), ...data.rows].map(row => [row.label, row])).values()],
      } : data }));
    } catch (failure) {
      if (serial.current === request) setState(previous => ({ key, error: failure.message, data: previous.data, retryAfter: after }));
    }
  }

  useEffect(() => {
    load();
    return () => { serial.current++; };
  }, [key]);

  return <Paper component="section" variant="outlined" sx={{ p: { xs: 1.5, sm: 2.5 }, minWidth: 0 }}>
    <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 1.5, mb: 1.5 }}>
      <Typography variant="h2" component="h2">성과 구분</Typography>
      <SelectField size="small" label="구분 기준" choices={breakdownLabels} value={dimension} onChange={event => setDimension(event.target.value)} sx={{ minWidth: 170 }} />
    </Stack>
    {dimension === 'cta' && <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
      현재 소재의 CTA 유형으로 광고 성과를 묶습니다. 링크 클릭에는 CTA 버튼 외 링크 클릭도 포함되며 기간 중 소재 변경은 반영되지 않습니다.
    </Typography>}
    {(!result || result.loading) && <LinearProgress aria-label="성과 구분 조회 중" />}
    {result?.error && <RetryAlert error={result.error} onRetry={() => load(result.retryAfter)} />}
    {result?.data?.truncated && <Alert severity="info">조회 한도에 도달했습니다. 최대 500개 광고 또는 성과 행을 기준으로 집계했습니다.</Alert>}
    {!!rows.length && <>
      <TableContainer tabIndex={0} role="region" aria-label="성과 구분 표 스크롤 영역" sx={{ display: { xs: 'none', md: 'block' } }}>
        <Table aria-label="성과 구분" size="small" sx={{
          minWidth: 688, '& .MuiTableCell-root': { whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' },
        }}>
          <TableHead><TableRow>
            <TableCell scope="col">{breakdownLabels[dimension]}</TableCell>
            {keys.map(metric => <TableCell scope="col" key={metric} align="right">{analyticsLabels[metric]}</TableCell>)}
          </TableRow></TableHead>
          <TableBody>
            {rows.map(row => <TableRow key={row.label} hover>
              <TableCell component="th" scope="row">{friendly[row.label] || row.label}{row.ads ? ` · ${row.ads}개` : ''}</TableCell>
              {keys.map(metric => <TableCell key={metric} align="right">{analyticsValue(metric, row[metric], currency)}</TableCell>)}
            </TableRow>)}
          </TableBody>
        </Table>
      </TableContainer>
      <Stack spacing={1} sx={{ display: { xs: 'flex', md: 'none' } }}>
        {rows.map(row => <Paper key={row.label} variant="outlined" sx={{ p: 1.25 }}>
          <Typography variant="subtitle2" sx={{ mb: .75 }}>{friendly[row.label] || row.label}{row.ads ? ` · ${row.ads}개` : ''}</Typography>
          <Box component="dl" sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 1, m: 0 }}>
            {keys.map(metric => <Box key={metric} sx={{ minWidth: 0 }}>
              <Typography component="dt" variant="caption" color="text.secondary" sx={{ wordBreak: 'keep-all' }}>{analyticsLabels[metric]}</Typography>
              <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 700, overflowWrap: 'anywhere' }}>{analyticsValue(metric, row[metric], currency)}</Typography>
            </Box>)}
          </Box>
        </Paper>)}
      </Stack>
    </>}
    {result?.data && !rows.length && <Typography variant="body2" color="text.secondary">이 구분으로 표시할 성과가 없습니다.</Typography>}
    {result?.data?.after && <Button sx={{ mt: 1 }} onClick={() => load(result.data.after)} disabled={result.loading}>구분 결과 더 보기</Button>}
  </Paper>;
}
