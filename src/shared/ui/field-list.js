import { Box, Chip, Stack, Typography } from '@mui/material';

export default function FieldList({ data, omit = [], labels = {}, valueLabels = {} }) {
  const entries = Object.entries(data || {}).filter(([key, value]) => !omit.includes(key) && value != null && value !== '' &&
    (!Array.isArray(value) || value.length));
  if (!entries.length) return <Typography variant="body2" color="text.secondary">표시할 값이 없습니다.</Typography>;
  const nestedList = value => <FieldList data={value} labels={labels} valueLabels={valueLabels} />;
  return <Box component="dl" sx={{ m: 0, display: 'grid', gap: 1, minWidth: 0 }}>
    {entries.map(([key, value]) => {
      const nested = typeof value === 'object' && (!Array.isArray(value) || value.some(entry => typeof entry === 'object'));
      return <Box key={key} sx={{ display: 'grid', gridTemplateColumns: nested ? '1fr' : { xs: 'minmax(90px, 38%) 1fr', sm: 'minmax(128px, 34%) 1fr' }, gap: .75, minWidth: 0 }}>
        <Typography component="dt" variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{Object.hasOwn(labels, key) ? labels[key] : key.replaceAll('_', ' ')}</Typography>
        <Box component="dd" sx={{ m: 0, minWidth: 0, overflowWrap: 'anywhere' }}>
          {nested ? <Box sx={{ pl: 1.5, py: .5, borderLeft: '2px solid', borderColor: 'divider' }}>
            {Array.isArray(value) ? <Stack spacing={1.5}>{value.filter(Boolean).map((entry, index) =>
              <Box key={index}>{typeof entry === 'object' ? nestedList(entry) : <Typography variant="body2">{String(entry)}</Typography>}</Box>)}</Stack> : nestedList(value)}
          </Box> : Array.isArray(value) ? <Stack direction="row" spacing={.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
            {value.map((entry, index) => <Chip size="small" variant="outlined" key={index} label={String(entry)} />)}</Stack> :
            <Typography variant="body2">{typeof value === 'boolean' ? (value ? '사용' : '사용 안 함') : Object.hasOwn(valueLabels, value) ? valueLabels[value] : String(value)}</Typography>}
        </Box>
      </Box>;
    })}
  </Box>;
}
