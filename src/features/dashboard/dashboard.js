'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Alert, Box, Breadcrumbs, Button, LinearProgress, Menu, MenuItem, Paper, Stack, TextField, Typography,
} from '@mui/material';
import AddRounded from '@mui/icons-material/AddRounded';
import RefreshRounded from '@mui/icons-material/RefreshRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';
import { canChangeDelivery, child, entities, isMetaId } from '../../domains/advertising/model.js';
import api, { applyBulkEdit, readHierarchy } from '../../domains/advertising/client.js';
import AccountSettings from '../../domains/accounts/ui/account-settings.js';
import { readAccountPreferences, rememberAccount, rememberAliases } from '../../domains/accounts/preferences.js';
import Detail from '../../domains/advertising/ui/detail.js';
import Editor from '../../domains/advertising/ui/editor.js';
import BulkEdit from '../../domains/advertising/ui/bulk-edit.js';
import WorkspaceShell from './workspace-shell.js';
import ListToolbar, { metricKeys } from '../../domains/advertising/ui/list-toolbar.js';
import { advertisingCsv, downloadAdvertisingCsv, filterAdvertisingRows } from '../../domains/advertising/list-view.js';
import AdvertisingTable from '../../domains/advertising/ui/advertising-table.js';
import ActionDialog from '../../shared/ui/action-dialog.js';
import RetryAlert from '../../shared/ui/retry-alert.js';
import ReportPeriod from '../../domains/reporting/ui/report-period.js';
import useAccountPerformance from '../../domains/reporting/ui/use-account-performance.js';
import { nextMetricSort, sortByMetric } from '../../domains/reporting/presentation.js';
import { readPixelSettings } from '../../domains/measurement/pixel-settings.js';

const root = { kind: 'campaigns', parent: null, name: '캠페인' };
export default function Dashboard({ initialKind }) {
  const [trail, setTrail] = useState(() => initialKind === 'campaigns' ? [root] : [root, { kind: initialKind, parent: null, name: entities[initialKind].title }]);
  const [account, setAccount] = useState('');
  const [accounts, setAccounts] = useState([]);
  const [aliases, setAliases] = useState({});
  const [accountSettings, setAccountSettings] = useState(false);
  const [accountData, setAccountData] = useState(null);
  const [accountError, setAccountError] = useState('');
  const [rowMenu, setRowMenu] = useState(null);
  const [items, setItems] = useState([]);
  const [after, setAfter] = useState(null);
  const [range, setRange] = useState({ period: 'last_30d' });
  const [refresh, setRefresh] = useState(0);
  const [metricSort, setMetricSort] = useState(null);
  const [query, setQuery] = useState('');
  const [delivery, setDelivery] = useState('');
  const [columns, setColumns] = useState(metricKeys);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [switching, setSwitching] = useState(null);
  const [checked, setChecked] = useState([]);
  const [bulkAction, setBulkAction] = useState(null);
  const [bulkResult, setBulkResult] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState(null);
  const [reportRange, setReportRange] = useState(null);
  const [reportError, setReportError] = useState('');
  const [creating, setCreating] = useState(false);
  const [pixelDefaults, setPixelDefaults] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [adId, setAdId] = useState('');
  const [finding, setFinding] = useState(false);
  const requestNumber = useRef(0);
  const current = trail.at(-1);
  const entity = entities[current.kind];
  const needsParent = !!entity.parent && !current.parent;
  const canBulk = current.kind === 'adsets' || current.kind === 'ads';
  const filtered = filterAdvertisingRows(items, query, delivery);
  const statuses = [...new Set(items.map(item => item.effective_status).filter(Boolean))];
  const selectable = canBulk ? filtered.filter(item => canChangeDelivery(item.status)) : [];
  const checkedSet = new Set(checked);
  const selectedRows = selectable.filter(item => checkedSet.has(item.id));
  const metrics = useAccountPerformance({ load: api, accountId: account, kind: current.kind, items, range, refresh });
  const rows = sortByMetric(filtered, metricSort, (row, key) => metrics.rows?.[row.id]?.[key]);

  async function load(node, cursor, fresh = false, accountId = account) {
    const sequence = ++requestNumber.current;
    setLoading(true); setError('');
    if (!cursor) { setItems([]); setAfter(null); setChecked([]); setBulkResult(null); }
    try {
      const data = await api({ kind: node.kind, ...(accountId ? { accountId } : {}), ...(node.parent ? { parent: node.parent } : {}),
        ...(cursor ? { after: cursor } : {}), ...(fresh ? { fresh: '1' } : {}) });
      if (sequence !== requestNumber.current) return;
      setAccount(data.account);
      setItems(previous => cursor ? [...new Map([...previous, ...data.items].map(item => [item.id, item])).values()] : data.items);
      setAfter(data.after);
    } catch (failure) { if (sequence === requestNumber.current) setError(failure.message); }
    finally { if (sequence === requestNumber.current) setLoading(false); }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    api({ kind: 'accounts' }).then(data => {
      if (!active) return;
      const { accountId: saved, aliases: savedAliases } = readAccountPreferences();
      const selected = data.items.some(item => item.id === saved) ? saved : data.account;
      setAliases(savedAliases);
      setAccounts(data.items); setAccount(selected);
      load(current, null, false, selected);
    }).catch(failure => { if (active) { setError(failure.message); setLoading(false); } });
    return () => { active = false; };
  }, []);

  function navigate(next, accountId = account) {
    setTrail(next); setSelected(null); setCreating(false); setNotice(''); setRowMenu(null); setReportRange(null); setReportError('');
    setQuery(''); setDelivery('');
    load(next.at(-1), null, false, accountId);
  }

  function switchAccount(id) {
    if (id === account) return;
    setAccount(id); setAdId(''); setAccountData(null);
    rememberAccount(id);
    navigate([root], id);
  }

  function startCreating() {
    setPixelDefaults(current.kind === 'adsets' ? readPixelSettings(account) : null);
    setCreating(true);
  }

  function switchKind(kind) {
    if (kind === current.kind) { setSelected(null); return; }
    const index = trail.findIndex(node => node.kind === kind);
    navigate(index >= 0 ? trail.slice(0, index + 1) : [root, { kind, parent: null, name: entities[kind].title }]);
  }

  function showChildren(item) {
    navigate([...trail, { kind: child[current.kind], parent: item.id, name: item.name }]);
  }

  async function openSettings() {
    setAccountSettings(true); setAccountError(''); setAccountData(null);
    try { setAccountData(await api({ kind: 'account-settings', accountId: account })); }
    catch (failure) { setAccountError(failure.message); }
  }

  async function create(values) {
    setSaving(true); setNotice('');
    try {
      await api({}, 'POST', { kind: current.kind, parent: current.parent, accountId: account, values });
      setNotice(`${entity.title} 생성 완료`);
      setCreating(false); setSelected(null);
      await load(current);
    } finally { setSaving(false); }
  }

  async function saveDetail(values) {
    const target = selected;
    setSaving(true); setNotice('');
    try {
      await api({}, 'PATCH', { kind: current.kind, id: target.id, accountId: account, values });
      const updated = { ...target, ...values, ...(values.creative ? { creative: { id: values.creative.creative_id }, media: null } : {}) };
      const refreshed = await api({ accountId: account, kind: current.kind, id: target.id }).catch(() => null);
      const item = refreshed?.item || updated;
      setSelected(item);
      setItems(previous => previous.map(row => row.id === item.id ? item : row));
      setNotice(`${entity.title} 설정을 저장했습니다.`);
    } finally { setSaving(false); }
  }

  async function remove(item) {
    setSaving(true); setError(''); setNotice('');
    try {
      await api({}, 'DELETE', { kind: current.kind, id: item.id, accountId: account });
      setDeleteTarget(null); setSelected(null); setNotice(`${entity.title} 삭제 완료`);
      await load(current);
    } catch (failure) { setDeleteTarget(null); setError(failure.message); }
    finally { setSaving(false); }
  }

  async function toggleStatus(item, enabled) {
    const status = enabled ? 'ACTIVE' : 'PAUSED';
    setSwitching(item.id); setError(''); setNotice('');
    try {
      const result = await api({}, 'PATCH', { kind: current.kind, id: item.id, accountId: account, values: { status } });
      if (result.success === false) throw new Error('Meta에서 게재 설정 변경을 완료하지 못했습니다.');
      const response = await api({ kind: current.kind, id: item.id, accountId: account, statusOnly: '1' }).catch(() => null);
      setItems(previous => previous.map(row => row.id === item.id ? { ...row, ...(response?.item || { status, effective_status: null }) } : row));
      if (!response) setNotice('설정은 저장됐습니다. 게재 상태는 새로고침 후 확인하세요.');
    } catch (failure) { setError(failure.message); }
    finally { setSwitching(null); }
  }

  async function applyBulk(targets, values) {
    setSaving(true); setError(''); setNotice(''); setBulkResult(null);
    try {
      const outcomes = await applyBulkEdit({ kind: current.kind, accountId: account, ids: targets.map(item => item.id), values });
      const updates = new Map(outcomes.filter(row => row.item).map(row => [row.id, row.item]));
      const names = new Map(targets.map(item => [item.id, item.name]));
      setItems(previous => previous.map(row => updates.has(row.id) ? { ...row, ...updates.get(row.id) } : row));
      setChecked(previous => previous.filter(id => !updates.has(id)));
      setBulkResult({ updated: outcomes.filter(row => row.item && !row.skipped).length,
        skipped: outcomes.filter(row => row.skipped).length,
        errors: outcomes.filter(row => row.error).map(row => ({ ...row, name: names.get(row.id) })) });
    } finally { setSaving(false); setBulkAction(null); }
  }

  async function showDetail(item) {
    if (saving || loading || finding || switching) return;
    setError(''); setNotice(''); setReportRange(null); setReportError(''); setSelected(item);
    if (current.kind !== 'ads') return;
    try {
      const data = await api({ accountId: account, kind: 'ads', id: item.id });
      setSelected(previous => previous?.id === item.id ? data.item : previous);
    } catch {
      setSelected(previous => previous?.id === item.id ? { ...previous, media: { assets: [], warning: '추가 소재 정보를 불러오지 못했습니다.' } } : previous);
    }
  }

  async function openResult(id, level, range = null) {
    if (finding) return;
    setError(''); setNotice(''); setReportError('');
    const kind = level === 'adset' ? 'adsets' : 'ads';
    setFinding(true);
    try {
      const { item, campaign, adset } = await readHierarchy({ accountId: account, kind, id });
      const next = [root, { kind: 'adsets', parent: campaign.id, name: campaign.name }];
      if (adset) next.push({ kind: 'ads', parent: adset.id, name: adset.name });
      navigate(next);
      setReportRange(range);
      setSelected(item);
    } catch (failure) { if (range) setReportError(failure.message); else setError(failure.message); }
    finally { setFinding(false); }
  }

  function jumpToAd(event) {
    event.preventDefault();
    const id = adId.trim();
    if (!isMetaId(id)) { setError('광고 ID는 숫자로 입력하세요.'); return; }
    openResult(id, 'ad');
  }

  const locked = saving || loading || finding || !!switching;
  function exportRows() {
    downloadAdvertisingCsv(advertisingCsv(rows, { columns, metrics: metrics.rows, currency: metrics.currency,
      range: { period: range.period, since: metrics.dateStart || range.since, until: metrics.dateEnd || range.until } }), current.kind);
  }

  return <WorkspaceShell kind={current.kind} locked={locked} onNavigate={switchKind} account={account}
    accounts={accounts} aliases={aliases} onAccount={switchAccount} onSettings={openSettings}>
    <Box component="main" sx={{ maxWidth: 1720, mx: 'auto', px: { xs: 1.5, sm: 2.5, lg: 3 }, py: { xs: 2.25, md: 3.5 }, minWidth: 0 }}>
    {selected && <Detail key={selected.id} item={selected} kind={current.kind} account={account} saving={saving} notice={notice}
      reportRange={reportRange} reportError={reportError} onReportSelect={openResult}
      onClose={() => setSelected(null)} onSave={saveDetail} onChild={child[current.kind] ? () => showChildren(selected) : undefined} />}
    <Box hidden={!!selected}>
    <Stack component="header" direction={{ xs: 'column', md: 'row' }} sx={{ mb: 3, gap: 2, justifyContent: 'space-between', alignItems: { md: 'flex-end' } }}>
      <Stack spacing={1}>
        {trail.length > 1 && <Breadcrumbs aria-label="관리 경로" separator="›">
          {trail.map((node, index) => index === trail.length - 1 ? <Typography key={node.kind} variant="body2" color="text.secondary" aria-current="page">{node.name}</Typography> :
            <Button key={node.kind} size="small" disabled={locked} sx={{ p: 0, minWidth: 'auto', minHeight: 0 }}
              onClick={() => navigate(trail.slice(0, index + 1))}>{node.name}</Button>)}
        </Breadcrumbs>}
        <Typography variant="h1">{entity.title}</Typography>
      </Stack>
      <Stack component="form" onSubmit={jumpToAd} direction="row" spacing={1} sx={{ width: { xs: '100%', md: 'auto' } }}>
        <TextField size="small" fullWidth label="광고 ID" placeholder="숫자만 입력" value={adId}
          slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 32 } }} onChange={event => setAdId(event.target.value)} />
        <Button type="submit" variant="outlined" disabled={locked || !adId.trim()} startIcon={<SearchRounded />} sx={{ flexShrink: 0 }}>이동</Button>
      </Stack>
    </Stack>

    <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
    <Box>
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ px: { xs: 1.5, sm: 2.25 }, py: 1.75, justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' } }}>
      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
        {needsParent ? <Button variant="contained" startIcon={<AddRounded />} disabled={locked || !account} onClick={() => switchKind(entity.parent)}>
          {entities[entity.parent].title} 선택 후 생성</Button> :
          <Button variant="contained" startIcon={<AddRounded />} disabled={locked || !account} onClick={startCreating}>새 {entity.title}</Button>}
        <Button variant="outlined" startIcon={<RefreshRounded />} disabled={locked} onClick={() => { setNotice(''); setRefresh(value => value + 1); load(current, null, true); }}>새로고침</Button>
      </Stack>
      <ReportPeriod value={range} onChange={setRange} dateStart={metrics.dateStart} dateEnd={metrics.dateEnd} />
    </Stack>
    <ListToolbar query={query} onSearch={value => { setQuery(value); setChecked([]); }}
      delivery={delivery} onDelivery={value => { setDelivery(value); setChecked([]); }} statuses={statuses}
      columns={columns} onColumns={keys => {
        setColumns(keys);
        if (metricSort && !keys.includes(metricSort.key)) setMetricSort(null);
      }} onExport={exportRows} exportingDisabled={locked || metrics.loading || !rows.length}
      sort={metricSort} onSort={setMetricSort} />
    {!!selectedRows.length && <Stack direction="row" useFlexGap spacing={1}
      sx={{ px: 2.5, py: 1.25, bgcolor: 'primary.light', alignItems: 'center', flexWrap: 'wrap', borderTop: '1px solid', borderColor: 'divider' }}>
      <Typography variant="body2" sx={{ fontWeight: 750, mr: 0.5 }}>{selectedRows.length}개 선택됨</Typography>
      <Button size="small" variant="outlined" disabled={locked} onClick={() => setBulkAction('ACTIVE')}>활성화</Button>
      <Button size="small" variant="outlined" disabled={locked} onClick={() => setBulkAction('PAUSED')}>일시 중지</Button>
      {current.kind === 'adsets' && <Button size="small" variant="outlined" disabled={locked} onClick={() => setBulkAction('budget')}>예산 변경</Button>}
      <Button size="small" disabled={locked} onClick={() => setChecked([])}>선택 해제</Button>
    </Stack>}
    {bulkResult && <Alert severity={bulkResult.errors.length ? 'warning' : 'success'} onClose={() => setBulkResult(null)} sx={{ mx: 2.5, mt: 1.5 }}>
      <Typography variant="body2">{bulkResult.updated}개 변경 완료{bulkResult.skipped ? ` · ${bulkResult.skipped}개 이미 동일` : ''}{bulkResult.errors.length ? ` · ${bulkResult.errors.length}개 실패` : ''}</Typography>
      {!!bulkResult.errors.length && <Box component="ul" sx={{ mb: 0, pl: 2 }}>
        {bulkResult.errors.map(row => <li key={row.id}>{row.name || row.id} · {row.error}</li>)}
      </Box>}
    </Alert>}
    {(loading || finding || metrics.loading) && <LinearProgress aria-label="Meta에서 불러오는 중" />}
    {(error || notice || metrics.error) && <Stack spacing={1} sx={{ px: 2.5, pb: 2 }}>
      {error && <Alert severity="error">{error}</Alert>}
      {notice && <Alert severity="success">{notice}</Alert>}
      {metrics.error && <RetryAlert error={metrics.error} onRetry={() => setRefresh(value => value + 1)} />}
    </Stack>}
    {creating && <Editor key={current.kind} kind={current.kind} pixelDefaults={pixelDefaults}
      saving={saving} onSave={create} onClose={() => setCreating(false)} parentName={current.parent ? current.name : null} />}
    {bulkAction && <BulkEdit rows={selectedRows} kind={entity.title} action={bulkAction} saving={saving}
      onClose={() => setBulkAction(null)} onApply={applyBulk} />}
    {deleteTarget && <ActionDialog title={`${entity.title} 삭제`} maxWidth="xs" color="error" busy={saving} dividers={false}
      onClose={() => setDeleteTarget(null)} onConfirm={() => remove(deleteTarget)} confirmLabel={saving ? '삭제 중…' : '삭제'}>
      ‘{deleteTarget.name}’을 삭제할까요?{child[current.kind] ? ' 하위 항목에도 영향을 줄 수 있습니다.' : ''}
    </ActionDialog>}
    {!!rows.length && <AdvertisingTable kind={current.kind} rows={rows} metrics={metrics} columns={columns} sort={metricSort}
      onSort={key => setMetricSort(previous => nextMetricSort(previous, key))} locked={locked}
      selection={{ canBulk, selectable, selectedCount: selectedRows.length, checkedSet,
        onSelect: (id, enabled) => setChecked(previous => enabled ? [...new Set([...previous, id])] : previous.filter(value => value !== id)),
        onSelectAll: enabled => setChecked(enabled ? selectable.map(item => item.id) : []) }}
      openMenuId={rowMenu?.item.id} onOpenMenu={(anchor, item) => setRowMenu({ anchor, item })}
      onDetail={showDetail} onChildren={showChildren} onToggleStatus={toggleStatus} />}
    {!!items.length && <Stack direction="row" sx={{ px: 2.5, py: 1.5, justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
      <Typography variant="caption" color="text.secondary">{rows.length}개 표시{rows.length !== items.length ? ` / ${items.length}개 불러옴` : ''}{after ? ' · 불러온 항목 기준' : ''}</Typography>
      {metrics.dateStart && <Typography variant="caption" color="text.secondary">{metrics.dateStart} ~ {metrics.dateEnd} · 웹사이트 예약 기준</Typography>}
    </Stack>}
    {!!items.length && !rows.length && <Typography color="text.secondary" sx={{ px: 2.25, pb: 2 }}>검색 조건에 맞는 항목이 없습니다.</Typography>}
    {after && <Box sx={{ p: 2, textAlign: 'center' }}><Button variant="outlined" disabled={locked} onClick={() => load(current, after)}>더 불러오기</Button></Box>}
    {!items.length && !loading && !error && account && <Typography color="text.secondary" sx={{ p: 3 }}>표시할 {entity.title}이 없습니다.</Typography>}
    <Menu anchorEl={rowMenu?.anchor} open={!!rowMenu} onClose={() => setRowMenu(null)}>
      <MenuItem onClick={() => { showDetail(rowMenu.item); setRowMenu(null); }}>설정 수정</MenuItem>
      <MenuItem sx={{ color: 'error.main' }} onClick={() => { setDeleteTarget(rowMenu.item); setRowMenu(null); }}>삭제</MenuItem>
    </Menu>
    </Box>
    </Paper>
    </Box>
    {accountSettings && <AccountSettings accounts={accounts} aliases={aliases} data={accountData} error={accountError}
      onClose={() => setAccountSettings(false)} onSave={draft => {
        setAliases(rememberAliases(draft));
        setAccountSettings(false);
      }} />}
    </Box>
  </WorkspaceShell>;
}
