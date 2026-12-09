'use client';

import { useEffect, useState } from 'react';
import { Alert, Box, Button, Chip, Divider, LinearProgress, List, ListItem, ListItemButton, ListItemText, Paper, Stack, Typography } from '@mui/material';
import AccountTreeOutlined from '@mui/icons-material/AccountTreeOutlined';
import LaunchRounded from '@mui/icons-material/LaunchRounded';
import SensorsOutlined from '@mui/icons-material/SensorsOutlined';
import api from '../../domains/advertising/client.js';
import { groupPortfolios } from '../../domains/accounts/portfolios.js';
import { conversionEvents, readPixelSettings, savePixelSettings } from '../../domains/measurement/pixel-settings.js';
import SelectField from '../../shared/ui/select-field.js';
import AccountWorkspace from '../dashboard/account-workspace.js';

export default function Connections() {
  return <AccountWorkspace section="connections">{workspace => <ConnectionsView {...workspace} />}</AccountWorkspace>;
}

function ConnectionsView({ account, accounts, aliases, selectAccount }) {
  const [portfolios, setPortfolios] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api({ kind: 'account-settings' }).then(data => { if (active) setPortfolios(data); })
      .catch(failure => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, []);

  return <Stack spacing={2.5}>
    <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', gap: 1.5, alignItems: { sm: 'center' } }}>
      <Stack spacing={.75}>
        <Typography variant="h1" component="h1">비즈니스 연결</Typography>
        <Typography variant="body2" color="text.secondary">비즈니스 포트폴리오에서 광고 계정을 선택하고 해당 계정의 픽셀을 확인합니다.</Typography>
      </Stack>
      <Button variant="outlined" target="_blank" rel="noreferrer" sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }}
        href={`https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=${account}`}
        endIcon={<LaunchRounded fontSize="small" />}>Meta 광고 관리자</Button>
    </Stack>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(280px, 1fr) minmax(0, 1.6fr)' }, gap: 2 }}>
      <Paper variant="outlined" sx={{ p: { xs: 1.75, sm: 2.5 }, minWidth: 0 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.75 }}><AccountTreeOutlined color="primary" /><Typography variant="h2" component="h2">비즈니스 · 광고 계정</Typography></Stack>
        {error && <Alert severity="warning" sx={{ mb: 2 }}>{error}</Alert>}
        {!portfolios && !error && <LinearProgress aria-label="비즈니스 포트폴리오 조회 중" />}
        {portfolios?.identity && <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>연결된 Meta 사용자 · {portfolios.identity.name || portfolios.identity.id}</Typography>}
        <Stack spacing={1.5} divider={<Divider flexItem />}>
          {groupPortfolios(portfolios?.items || accounts).map(({ business, accounts: children }) => <Box key={business?.id || 'unavailable'}>
            <Typography variant="subtitle2" sx={{ mb: .5 }}>{business?.name || (business?.id ? '비즈니스 포트폴리오' : '비즈니스 소속 미확인')}</Typography>
            {business?.id && <Typography variant="caption" color="text.secondary">{business.id}{business.source === 'configuration' ? ' · 로컬에 등록된 관리 범위' : ''}</Typography>}
            <List disablePadding sx={{ mt: .5 }}>
              {children.map(entry => <ListItem key={entry.id} disablePadding>
                <ListItemButton selected={entry.id === account} onClick={() => selectAccount(entry.id)} sx={{ borderRadius: 2 }}>
                  <ListItemText primary={aliases[entry.id] || entry.alias || entry.details?.name || entry.name || entry.id}
                    secondary={[entry.id, entry.details?.currency, entry.portfolioError].filter(Boolean).join(' · ')}
                    slotProps={{ primary: { variant: 'body2', fontWeight: 700 }, secondary: { variant: 'caption', sx: { overflowWrap: 'anywhere' } } }} />
                </ListItemButton>
              </ListItem>)}
            </List>
          </Box>)}
        </Stack>
      </Paper>
      <PixelPanel key={account} account={account} />
    </Box>
  </Stack>;
}

function PixelPanel({ account }) {
  const [saved, setSaved] = useState(null);
  const [pixelId, setPixelId] = useState('');
  const [eventName, setEventName] = useState('SCHEDULE');
  const [pixels, setPixels] = useState([]);
  const [after, setAfter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);

  async function read(cursor, fresh = false, active = () => true) {
    setLoading(true);
    setError('');
    try {
      const data = await api({ kind: 'pixels', accountId: account, ...(cursor ? { after: cursor } : {}), ...(fresh ? { fresh: '1' } : {}) });
      if (!active()) return;
      setPixels(previous => cursor ? [...new Map([...previous, ...data.items].map(item => [item.id, item])).values()] : data.items);
      setAfter(data.after);
    } catch (failure) { if (active()) setError(failure.message); }
    finally { if (active()) setLoading(false); }
  }

  useEffect(() => {
    let active = true;
    const defaults = readPixelSettings(account);
    setSaved(defaults);
    setPixelId(defaults?.pixelId || '');
    setEventName(defaults?.eventName || 'SCHEDULE');
    read(null, false, () => active);
    return () => { active = false; };
  }, [account]);

  function save(event) {
    event.preventDefault();
    try {
      const value = pixelId ? { pixelId, eventName } : null;
      savePixelSettings(account, value);
      setSaved(value);
      setNotice({ severity: 'success', text: value ? '이 브라우저에 기본 픽셀과 이벤트를 저장했습니다.' : '기본 픽셀 설정을 해제했습니다.' });
    } catch (failure) { setNotice({ severity: 'error', text: failure.message }); }
  }

  const options = Object.fromEntries(pixels.filter(item => !item.unavailable).map(item => [item.id, `${item.name || '픽셀'} · ${item.id}`]));
  if (pixelId && !Object.hasOwn(options, pixelId)) options[pixelId] = `기존 설정 · ${pixelId}`;
  const canSave = (pixelId ? pixelId !== saved?.pixelId || eventName !== saved?.eventName : !!saved) &&
    (!pixelId || pixelId === saved?.pixelId || pixels.some(item => item.id === pixelId && !item.unavailable));
  const eventsManager = 'https://business.facebook.com/events_manager2/list';
  return <Paper variant="outlined" sx={{ p: { xs: 1.75, sm: 2.5 }, minWidth: 0 }}>
    <Stack spacing={2}>
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between', gap: 1 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}><SensorsOutlined color="primary" /><Typography variant="h2" component="h2">Meta 픽셀</Typography></Stack>
        <Button href={eventsManager} target="_blank" rel="noreferrer" size="small" endIcon={<LaunchRounded fontSize="small" />}>이벤트 관리자</Button>
      </Stack>
      {loading && <LinearProgress aria-label="픽셀 조회 중" />}
      {error && <Alert severity="warning" action={<Button onClick={() => read(null, true)} disabled={loading}>다시 조회</Button>}>{error}</Alert>}
      {!error && !loading && !pixels.length && <Typography variant="body2" color="text.secondary">이 광고 계정에서 조회된 픽셀이 없습니다.</Typography>}
      {!!pixels.length && <Stack divider={<Divider flexItem />} spacing={1.25}>
        {pixels.map(item => <Stack key={item.id} direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1, minWidth: 0, flexWrap: 'wrap' }}>
          <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
            <Typography variant="body2" sx={{ fontWeight: 750 }}>{item.name || '픽셀'}</Typography>
            <Typography variant="caption" color="text.secondary">{item.id} · {item.lastFiredAt ? `최근 이벤트 ${item.lastFiredAt}` : '최근 이벤트 정보 없음'}</Typography>
            {item.business?.name && <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{item.business.name}</Typography>}
          </Box>
          {item.unavailable ? <Chip label="사용 불가" size="small" /> : saved?.pixelId === item.id ? <Chip label="기본 픽셀" size="small" color="primary" /> : null}
        </Stack>)}
      </Stack>}
      {after && <Button onClick={() => read(after)} disabled={loading}>픽셀 더 보기</Button>}
      <Divider />
      <Stack component="form" spacing={1.5} onSubmit={save}>
        <Typography variant="subtitle1" sx={{ fontWeight: 750 }}>새 광고 세트의 기본 설정</Typography>
        <Typography variant="body2" color="text.secondary">이 브라우저에 저장되며 새 광고 세트 편집 화면에서 선택해 적용할 수 있습니다.</Typography>
        <SelectField size="small" label="기본 픽셀" choices={options} emptyLabel="기본 픽셀 없음" value={pixelId}
          onChange={event => { setPixelId(event.target.value); setNotice(null); }} />
        <SelectField size="small" label="전환 이벤트" choices={conversionEvents} value={eventName} disabled={!pixelId}
          onChange={event => { setEventName(event.target.value); setNotice(null); }} />
        <Button type="submit" variant="contained" disabled={!canSave} sx={{ alignSelf: 'flex-start' }}>기본 설정 저장</Button>
        {notice && <Alert severity={notice.severity}>{notice.text}</Alert>}
      </Stack>
    </Stack>
  </Paper>;
}
