import { Box, Button, ButtonBase, Checkbox, Chip, IconButton, Paper, Stack, Switch, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Tooltip, Typography } from '@mui/material';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded';
import { canChangeDelivery, child, entities, statusLabels } from '../model.js';
import CreativeImage from '../../creatives/ui/creative-image.js';
import { formatInsight } from '../../reporting/presentation.js';
import MetricHeadings, { metricColumnWidths } from '../../reporting/ui/metric-headings.js';
import MetricValues from '../../reporting/ui/metric-values.js';

function AdName({ item, kind, onDetail, locked }) {
  return <ButtonBase disabled={locked} onClick={event => { event.stopPropagation(); onDetail(item); }} sx={{
    justifyContent: 'flex-start', textAlign: 'left', width: '100%', minWidth: 0, borderRadius: 1.5, color: 'primary.main',
    '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
  }}>
    <Stack component="span" direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0, width: '100%' }}>
      {kind === 'ads' && <CreativeImage thumbnail url={item.creative?.thumbnail_url} fallback={item.creative?.image_url} />}
      <Box component="span" sx={{ display: 'block', minWidth: 0 }}>
        <Typography component="span" variant="body2" noWrap title={item.name} sx={{ display: 'block', fontWeight: 750 }}>{item.name}</Typography>
        <Typography component="span" variant="caption" color="text.secondary" sx={{ display: 'block', fontVariantNumeric: 'tabular-nums' }}>{item.id}</Typography>
      </Box>
    </Stack>
  </ButtonBase>;
}

export default function AdvertisingTable({ kind, rows, metrics, columns, sort, onSort, locked, selection, openMenuId,
  onOpenMenu, onDetail, onChildren, onToggleStatus }) {
  const entity = entities[kind];
  const { canBulk, selectable, selectedCount, checkedSet, onSelect, onSelectAll } = selection;
  const sizes = [...(canBulk ? [42] : []), 57, undefined, 104, ...columns.map(key => metricColumnWidths[key]), 96];
  const stop = event => event.stopPropagation();
  const selectAll = <Checkbox size="small" checked={!!selectable.length && selectedCount === selectable.length}
    indeterminate={!!selectedCount && selectedCount < selectable.length} disabled={locked || !selectable.length}
    slotProps={{ input: { 'aria-label': '표시된 항목 전체 선택', 'aria-checked': selectedCount > 0 && selectedCount < selectable.length ? 'mixed' : undefined } }}
    onChange={(_, enabled) => onSelectAll(enabled)} />;
  const selectRow = item => <Checkbox size="small" checked={checkedSet.has(item.id)} disabled={locked || !canChangeDelivery(item.status)}
    slotProps={{ input: { 'aria-label': `${item.name} 선택` } }} onChange={(_, enabled) => onSelect(item.id, enabled)} />;
  const toggle = item => <Switch size="small" checked={item.status === 'ACTIVE'} disabled={locked || !canChangeDelivery(item.status)}
    slotProps={{ input: { role: 'switch', 'aria-label': `${item.name} 활성 상태` } }} onChange={(_, enabled) => onToggleStatus(item, enabled)} />;
  const delivery = item => <Chip size="small" variant="outlined" title={item.effective_status}
    label={statusLabels[item.effective_status] || item.effective_status || '—'}
    color={item.effective_status === 'ACTIVE' ? 'success' : 'default'} sx={{ maxWidth: '100%' }} />;
  const actions = item => <Stack direction="row" spacing={.25} sx={{ justifyContent: 'flex-end', flexShrink: 0 }}>
    {child[kind] && <Tooltip title={`${entities[child[kind]].title} 보기`}>
      <IconButton size="small" aria-label={`${item.name} ${entities[child[kind]].title} 보기`} disabled={locked} onClick={() => onChildren(item)}>
        <ArrowForwardRounded fontSize="small" />
      </IconButton>
    </Tooltip>}
    <Tooltip title="더보기"><IconButton size="small" aria-label={`${item.name} 더보기`} aria-haspopup="menu" disabled={locked}
      aria-expanded={openMenuId === item.id} onClick={event => onOpenMenu(event.currentTarget, item)}><MoreHorizRounded fontSize="small" /></IconButton></Tooltip>
  </Stack>;

  return <>
    <TableContainer tabIndex={0} role="region" aria-label={`${entity.title} 목록 스크롤 영역`} sx={{ display: { xs: 'none', md: 'block' } }}>
      <Table size="small" aria-label={`${entity.title} 목록`} sx={{
        tableLayout: 'fixed', minWidth: sizes.reduce((width, size) => width + (size || 170), 0),
        '& .MuiTableCell-root': { px: 1.25 }, '& .MuiTableCell-paddingCheckbox': { px: 0 },
        '& .MuiTableCell-head': { whiteSpace: 'nowrap', fontSize: '.8125rem', py: 1.5 },
        '& .MuiTableCell-body': { py: 1.125, fontVariantNumeric: 'tabular-nums' },
      }}>
        <colgroup>{sizes.map((width, index) => <col key={index} style={width ? { width } : undefined} />)}</colgroup>
        <TableHead><TableRow>
          {canBulk && <TableCell padding="checkbox" align="center" scope="col">{selectAll}</TableCell>}
          <TableCell scope="col" align="center">설정</TableCell>
          <TableCell scope="col">{entity.title} 이름</TableCell>
          <TableCell scope="col">게재 상태</TableCell>
          <MetricHeadings sort={sort} onSort={onSort} columns={columns} />
          <TableCell scope="col" align="right">작업</TableCell>
        </TableRow></TableHead>
        <TableBody>{rows.map(item => <TableRow key={item.id} hover selected={checkedSet.has(item.id)} onClick={() => onDetail(item)} sx={{ cursor: locked ? 'default' : 'pointer' }}>
          {canBulk && <TableCell padding="checkbox" align="center" onClick={stop}>{selectRow(item)}</TableCell>}
          <TableCell align="center" onClick={stop}>{toggle(item)}</TableCell>
          <TableCell component="th" scope="row"><AdName item={item} kind={kind} onDetail={onDetail} locked={locked} /></TableCell>
          <TableCell>{delivery(item)}</TableCell>
          {columns.map(key => <TableCell key={key} align="right" sx={{ whiteSpace: 'nowrap' }}>{formatInsight(key, metrics.rows?.[item.id]?.[key], metrics.currency)}</TableCell>)}
          <TableCell onClick={stop}>{actions(item)}</TableCell>
        </TableRow>)}</TableBody>
      </Table>
    </TableContainer>
    <Stack component="ul" aria-label={`${entity.title} 목록`} sx={{ display: { xs: 'flex', md: 'none' }, gap: 1, p: 1.5, m: 0, listStyle: 'none' }}>
      {canBulk && <Box component="li"><Stack direction="row" sx={{ alignItems: 'center' }}>{selectAll}<Typography variant="body2">표시된 항목 전체 선택</Typography></Stack></Box>}
      {rows.map(item => <Paper key={item.id} component="li" variant="outlined" sx={{ p: 1.25, bgcolor: checkedSet.has(item.id) ? 'primary.light' : 'background.paper' }}>
        <Stack spacing={1}>
          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: .5 }}>
            {canBulk && selectRow(item)}
            <Box sx={{ flex: 1, minWidth: 0 }}><AdName item={item} kind={kind} onDetail={onDetail} locked={locked} /></Box>
            {actions(item)}
          </Stack>
          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            {delivery(item)}
            <Stack direction="row" spacing={.5} sx={{ alignItems: 'center' }}><Typography variant="caption" color="text.secondary">설정</Typography>{toggle(item)}</Stack>
          </Stack>
          <MetricValues columns={columns} values={metrics.rows?.[item.id]} currency={metrics.currency} />
        </Stack>
      </Paper>)}
    </Stack>
  </>;
}
