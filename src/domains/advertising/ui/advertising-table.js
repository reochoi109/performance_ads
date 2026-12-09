import { Box, Button, ButtonBase, Checkbox, Chip, IconButton, Stack, Switch, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Tooltip, Typography } from '@mui/material';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded';
import { canChangeDelivery, child, entities, statusLabels } from '../model.js';
import CreativeImage from '../../creatives/ui/creative-image.js';
import { insightMetricLabels } from '../../reporting/metrics.js';
import { formatInsight } from '../../reporting/presentation.js';
import MetricHeadings from '../../reporting/ui/metric-headings.js';

export default function AdvertisingTable({ kind, rows, metrics, sort, onSort, locked, selection, openMenuId,
  onOpenMenu, onDetail, onChildren, onToggleStatus }) {
  const entity = entities[kind];
  const { canBulk, selectable, selectedCount, checkedSet, onSelect, onSelectAll } = selection;
  return <TableContainer><Table size="small" aria-label={`${entity.title} 목록`} sx={{ minWidth: 1040 }}>
      <TableHead><TableRow>{canBulk && <TableCell padding="checkbox">
        <Checkbox size="small" checked={!!selectable.length && selectedCount === selectable.length}
          indeterminate={!!selectedCount && selectedCount < selectable.length} disabled={locked || !selectable.length}
          slotProps={{ input: { 'aria-label': '불러온 항목 전체 선택',
            'aria-checked': selectedCount > 0 && selectedCount < selectable.length ? 'mixed' : undefined } }}
          onChange={(_, enabled) => onSelectAll(enabled)} />
      </TableCell>}<TableCell>설정</TableCell><TableCell>{entity.title} 이름</TableCell><TableCell>게재 상태</TableCell>
        <MetricHeadings sort={sort} onSort={onSort} />
        <TableCell align="right">작업</TableCell></TableRow></TableHead>
      <TableBody>{rows.map(item => {
        const status = item.effective_status;
        return <TableRow key={item.id} hover selected={checkedSet.has(item.id)} onClick={() => onDetail(item)} sx={{ cursor: locked ? 'default' : 'pointer' }}>
          {canBulk && <TableCell padding="checkbox" onClick={event => event.stopPropagation()}>
            <Checkbox size="small" checked={checkedSet.has(item.id)} disabled={locked || !canChangeDelivery(item.status)}
              slotProps={{ input: { 'aria-label': `${item.name} 선택` } }}
              onChange={(_, enabled) => onSelect(item.id, enabled)} />
          </TableCell>}
          <TableCell onClick={event => event.stopPropagation()}>
            <Switch size="small" checked={item.status === 'ACTIVE'} disabled={locked || !canChangeDelivery(item.status)}
              slotProps={{ input: { role: 'switch', 'aria-label': `${item.name} 활성 상태` } }} onChange={(_, enabled) => onToggleStatus(item, enabled)} />
          </TableCell>
          <TableCell><ButtonBase disabled={locked} onClick={event => { event.stopPropagation(); onDetail(item); }}
            sx={{ textAlign: 'left', borderRadius: 1, color: 'primary.main', '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' } }}>
          <Stack component="span" direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            {kind === 'ads' && <CreativeImage thumbnail url={item.creative?.thumbnail_url} fallback={item.creative?.image_url} />}
            <Box component="span" sx={{ display: 'grid', minWidth: 0, overflowWrap: 'anywhere' }}>
              <Typography component="span" variant="body2" sx={{ fontWeight: 700 }}>{item.name}</Typography>
              <Typography component="span" variant="caption" color="text.secondary">{item.id}</Typography></Box>
          </Stack></ButtonBase></TableCell>
          <TableCell><Chip size="small" variant="outlined" label={statusLabels[status] || status || '—'} color={status === 'ACTIVE' ? 'success' : 'default'} /></TableCell>
          {Object.keys(insightMetricLabels).map(key => <TableCell key={key} align="right" sx={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
            {formatInsight(key, metrics.rows?.[item.id]?.[key], metrics.currency)}
          </TableCell>)}
          <TableCell onClick={event => event.stopPropagation()}><Stack direction="row" spacing={0.5} useFlexGap sx={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            {child[kind] && <Button size="small" variant="outlined" endIcon={<ArrowForwardRounded />} disabled={locked}
              onClick={() => onChildren(item)}>{entities[child[kind]].title} 보기</Button>}
            <Tooltip title="더보기"><IconButton size="small" aria-label={`${item.name} 더보기`} aria-haspopup="menu" disabled={locked}
              aria-expanded={openMenuId === item.id} onClick={event => onOpenMenu(event.currentTarget, item)}><MoreHorizRounded /></IconButton></Tooltip>
          </Stack></TableCell>
        </TableRow>;
      })}</TableBody>
    </Table></TableContainer>;
}
