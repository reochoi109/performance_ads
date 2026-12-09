import { AppBar, Avatar, Container, IconButton, MenuItem, TextField, Toolbar, Tooltip, Typography } from '@mui/material';
import CampaignOutlined from '@mui/icons-material/CampaignOutlined';
import SettingsOutlined from '@mui/icons-material/SettingsOutlined';

export default function AccountBar({ account, accounts, aliases, locked, onSelect, onSettings }) {
  return <AppBar position="static" color="inherit" elevation={0} sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
      <Toolbar component={Container} maxWidth="lg" sx={{ gap: 1.5, minHeight: 64 }}>
        <Avatar variant="rounded" sx={{ bgcolor: 'primary.main', width: 36, height: 36 }}><CampaignOutlined /></Avatar>
        <Typography sx={{ flexGrow: 1, fontWeight: 750 }}>메타 광고 관리</Typography>
        {account && <>
          <TextField select size="small" label="광고 계정" value={account} disabled={locked}
            sx={{ minWidth: 125, maxWidth: { xs: '45vw', sm: 320 } }} onChange={event => onSelect(event.target.value)}>
            {accounts.map(entry => {
              const label = aliases[entry.id] || entry.alias || entry.name;
              return <MenuItem value={entry.id} key={entry.id}>{label ? `${label} · ${entry.id}` : entry.id}</MenuItem>;
            })}
          </TextField>
          <Tooltip title="광고 계정 관리"><IconButton aria-label="광고 계정 관리" onClick={onSettings} disabled={locked}><SettingsOutlined /></IconButton></Tooltip>
        </>}
      </Toolbar>
    </AppBar>;
}
