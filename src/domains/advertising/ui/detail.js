import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Accordion, AccordionDetails, AccordionSummary, Alert, Box, Button, Paper, Stack, Tab, Tabs, Typography } from '@mui/material';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import { child, detailSections, entities } from '../model.js';
import api from '../client.js';
import Editor from './editor.js';
import { DetailSection, Fields } from './detail-data.js';
import Performance from '../../reporting/ui/performance.js';
import CreativeImage from '../../creatives/ui/creative-image.js';

const stringify = data => JSON.stringify(data, null, 2);
const prettyJson = { m: 0, p: 2, bgcolor: 'background.default', borderRadius: 1, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' };

export default function Detail({ item, kind, account, onClose, onSave, onChild, saving, notice, reportRange, onReportSelect, reportError }) {
  const [tab, setTab] = useState(reportRange ? 'performance' : 'settings');
  const [performanceOpened, setPerformanceOpened] = useState(!!reportRange);
  const [revision, setRevision] = useState(0);
  const titleRef = useRef(null);
  const tabsId = useId();
  useEffect(() => { titleRef.current?.focus(); }, []);
  const loadPerformance = useCallback(query => api({ accountId: account, kind, id: item.id, insights: '1', ...query }), [account, kind, item.id]);
  const { media, ...data } = item;
  const fallback = item.creative?.thumbnail_url || item.creative?.image_url;
  const thumbnail = media?.thumbnail || fallback;
  const assets = media?.assets?.length ? media.assets : [{ url: item.creative?.image_url }];
  const { targeting, creative, ...summary } = data;
  const tabs = { settings: '설정', ...(kind === 'ads' ? { media: '소재' } : {}), performance: '성과', details: '세부 정보' };
  return <Box component="section" aria-labelledby="detail-title">
    <Button startIcon={<ArrowBackRounded />} disabled={saving} onClick={onClose} sx={{ mb: 1, px: 0 }}>목록으로 돌아가기</Button>
    <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ alignItems: { sm: 'flex-end' }, justifyContent: 'space-between', gap: 2, mb: 2.5 }}>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" color="text.secondary">{entities[kind].title} · {item.id}</Typography>
        <Typography id="detail-title" component="h1" variant="h1" ref={titleRef} tabIndex={-1}
          sx={{ overflowWrap: 'anywhere', mt: 0.5 }}>{item.name}</Typography>
      </Box>
      {onChild && <Button variant="outlined" disabled={saving} endIcon={<ArrowForwardRounded />} onClick={onChild} sx={{ alignSelf: { xs: 'flex-start', sm: 'auto' } }}>
        {entities[child[kind]].title} 보기
      </Button>}
    </Stack>
    <Paper variant="outlined" sx={{ mb: 2 }}>
      <Tabs value={tab} onChange={(_, value) => { setTab(value); if (value === 'performance') setPerformanceOpened(true); }}
        aria-label="상세 탭" variant="scrollable" scrollButtons="auto" sx={{ px: 1 }}>
        {Object.entries(tabs).map(([value, label]) => <Tab key={value} value={value} label={label}
          id={`${tabsId}-${value}`} aria-controls={`${tabsId}-panel-${value}`} disabled={saving && value !== tab}
          sx={{ fontWeight: 700, minWidth: { xs: 68, sm: 96 } }} />)}
      </Tabs>
    </Paper>
    {notice && <Alert severity="success" sx={{ mb: 2 }}>{notice}</Alert>}
    <Box role="tabpanel" id={`${tabsId}-panel-settings`} aria-labelledby={`${tabsId}-settings`} hidden={tab !== 'settings'}>
      <Editor key={revision} inline kind={kind} item={item} saving={saving} onClose={() => setRevision(value => value + 1)}
        onSave={async values => { await onSave(values); setRevision(value => value + 1); }} />
    </Box>
    {kind === 'ads' && <Box role="tabpanel" id={`${tabsId}-panel-media`} aria-labelledby={`${tabsId}-media`} hidden={tab !== 'media'}>
      {tab === 'media' && <Stack spacing={2}>
          {media?.warning && <Alert severity="info">{media.warning}</Alert>}
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 250px), 1fr))', gap: 2 }}>
            {assets.map((asset, index) => <Paper key={asset.hash || asset.url || index} variant="outlined" sx={{ p: 1.5, minWidth: 0 }}>
              <CreativeImage url={asset.url || (index === 0 ? thumbnail : null)} fallback={index === 0 ? thumbnail : null} name={`${item.name} 소재 ${index + 1}`} />
              <Stack spacing={0.5} sx={{ mt: 1, overflowWrap: 'anywhere' }}>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{asset.name || item.creative?.name || '광고 소재'}</Typography>
                {asset.width && asset.height && <Typography variant="caption" color="text.secondary">{asset.width} × {asset.height} px</Typography>}
                {asset.hash && <Typography variant="caption" color="text.secondary">이미지 해시 · {asset.hash}</Typography>}
                {!asset.url && !!thumbnail && index === 0 && <Typography variant="caption" color="text.secondary">소재 썸네일</Typography>}
              </Stack>
            </Paper>)}
          </Box>
        {creative && <Fields data={creative} omit={['image_url', 'thumbnail_url']} />}
      </Stack>}
    </Box>}
    <Box role="tabpanel" id={`${tabsId}-panel-performance`} aria-labelledby={`${tabsId}-performance`} hidden={tab !== 'performance'}>
      {reportError && <Alert severity="warning" sx={{ mb: 2 }}>{reportError}</Alert>}
      {performanceOpened && <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
        <Performance load={loadPerformance} kind={kind} selectedId={item.id} onSelect={onReportSelect} initialRange={reportRange} />
      </Paper>}
    </Box>
    <Box role="tabpanel" id={`${tabsId}-panel-details`} aria-labelledby={`${tabsId}-details`} hidden={tab !== 'details'}>
      <Stack spacing={2}>
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 750, mb: 1 }}>개요</Typography>
          <Fields data={summary} omit={['id', 'name']} />
        </Paper>
        {targeting && <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 750, mb: 1 }}>타겟 및 노출 위치</Typography><Fields data={targeting} />
        </Paper>}
        {Object.entries(detailSections[kind]).map(([section, label]) => <DetailSection key={section} label={label}
          load={() => api({ accountId: account, kind, id: item.id, section })} />)}
        <Accordion disableGutters elevation={0} variant="outlined">
          <AccordionSummary expandIcon={<ExpandMoreRounded />}>원본 데이터 (JSON)</AccordionSummary>
          <AccordionDetails><Box component="pre" sx={prettyJson}>{stringify(data)}</Box></AccordionDetails>
        </Accordion>
      </Stack>
    </Box>
  </Box>;
}
