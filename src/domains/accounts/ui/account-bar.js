import { MenuItem, TextField, Typography } from '@mui/material';

export default function AccountBar({ account, accounts, aliases, locked, onSelect }) {
  if (!account) return null;
  const accountName = entry => aliases[entry.id] || entry.alias || entry.name || entry.id;
  return <TextField select size="small" label="광고 계정" value={account} disabled={locked}
    sx={{ width: { xs: 'min(43vw, 170px)', sm: 235 }, flexShrink: 0 }}
    slotProps={{ select: { renderValue: id => accountName(accounts.find(entry => entry.id === id) || { id }) } }}
    onChange={event => onSelect(event.target.value)}>
    {accounts.map(entry => <MenuItem value={entry.id} key={entry.id} sx={{ display: 'block', whiteSpace: 'normal' }}>
      <Typography variant="body2">{accountName(entry)}</Typography>
      {accountName(entry) !== entry.id && <Typography variant="caption" color="text.secondary">{entry.id}</Typography>}
    </MenuItem>)}
  </TextField>;
}
