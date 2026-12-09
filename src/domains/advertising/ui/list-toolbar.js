import { useState } from 'react';
import { Box, Button, Checkbox, FormControlLabel, InputAdornment, MenuItem, Popover, Stack, TextField, Typography } from '@mui/material';
import DownloadOutlined from '@mui/icons-material/DownloadOutlined';
import SearchRounded from '@mui/icons-material/SearchRounded';
import ViewColumnOutlined from '@mui/icons-material/ViewColumnOutlined';
import { insightMetricLabels } from '../../reporting/metrics.js';
import { statusLabels } from '../model.js';
import SelectField from '../../../shared/ui/select-field.js';

export const metricKeys = Object.keys(insightMetricLabels);
const presets = { '전체': metricKeys, '예약': ['spend', 'bookings', 'cost'], '게재': ['reach', 'impressions', 'frequency'] };

export default function ListToolbar({ query, onSearch, delivery, onDelivery, statuses, columns, onColumns, onExport,
  exportingDisabled, sort, onSort }) {
  const [anchor, setAnchor] = useState(null);
  const deliveryOptions = Object.fromEntries([...new Set([...statuses, ...(delivery ? [delivery] : [])])].map(key => [key, statusLabels[key] || key]));
  return <Stack sx={{ gap: 1, px: { xs: 1.5, sm: 2.25 }, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
    <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ gap: 1, alignItems: { sm: 'center' }, flexWrap: 'wrap' }}>
      <TextField size="small" label="이름 또는 ID 검색" value={query} onChange={event => onSearch(event.target.value)}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRounded fontSize="small" /></InputAdornment> } }}
        sx={{ width: { xs: '100%', sm: 245, lg: 264 } }} />
      <SelectField size="small" label="게재 상태" value={delivery} onChange={event => onDelivery(event.target.value)}
        choices={deliveryOptions} emptyLabel="전체 상태" sx={{ minWidth: 130, flexGrow: { xs: 1, sm: 0 } }} />
      <Stack direction="row" spacing={.75} sx={{ ml: { sm: 'auto' } }}>
        <Button variant="outlined" startIcon={<ViewColumnOutlined />} aria-haspopup="dialog" aria-expanded={!!anchor}
          onClick={event => setAnchor(event.currentTarget)} sx={{ flex: { xs: 1, sm: 'initial' } }}>열 설정</Button>
        <Button variant="outlined" startIcon={<DownloadOutlined />} disabled={exportingDisabled}
          onClick={onExport} sx={{ flex: { xs: 1, sm: 'initial' } }}>CSV 내보내기</Button>
      </Stack>
    </Stack>
    <Box sx={{ display: { xs: 'block', md: 'none' } }}>
      <TextField fullWidth select size="small" label="성과 정렬" value={sort ? `${sort.key}:${sort.direction}` : ''}
        onChange={event => {
          const [key, direction] = event.target.value.split(':');
          onSort(key ? { key, direction } : null);
        }}>
        <MenuItem value="">기본 순서</MenuItem>
        {columns.flatMap(key => [
          <MenuItem key={`${key}:desc`} value={`${key}:desc`}>{insightMetricLabels[key]} 높은 순</MenuItem>,
          <MenuItem key={`${key}:asc`} value={`${key}:asc`}>{insightMetricLabels[key]} 낮은 순</MenuItem>,
        ])}
      </TextField>
    </Box>
    <Popover anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      transformOrigin={{ vertical: 'top', horizontal: 'right' }} slotProps={{ paper: { role: 'dialog', 'aria-label': '표시할 지표' } }}>
      <Stack sx={{ p: 1.5, minWidth: 180 }}>
        <Typography variant="subtitle2" sx={{ px: 1, pb: .5 }}>지표 표시</Typography>
        <Stack direction="row" spacing={.5}>
          {Object.entries(presets).map(([label, keys]) => <Button key={label} size="small" onClick={() => onColumns(keys)}>{label}</Button>)}
        </Stack>
        {metricKeys.map(key => <FormControlLabel key={key} sx={{ m: 0 }} control={<Checkbox checked={columns.includes(key)} size="small"
          onChange={(_, checked) => onColumns(metricKeys.filter(metric => metric === key ? checked : columns.includes(metric)))} />}
          label={<Typography variant="body2">{insightMetricLabels[key]}</Typography>} />)}
      </Stack>
    </Popover>
  </Stack>;
}
