import Link from 'next/link';
import { useId, useState } from 'react';
import {
  AppBar, Avatar, Box, Button, Drawer, IconButton, List, ListItem, ListItemButton, ListItemIcon,
  ListItemText, Stack, Toolbar, Tooltip, Typography, useMediaQuery,
} from '@mui/material';
import CampaignOutlined from '@mui/icons-material/CampaignOutlined';
import AccountTreeOutlined from '@mui/icons-material/AccountTreeOutlined';
import BarChartRounded from '@mui/icons-material/BarChartRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import LayersOutlined from '@mui/icons-material/LayersOutlined';
import LoginRounded from '@mui/icons-material/LoginRounded';
import MenuRounded from '@mui/icons-material/MenuRounded';
import SettingsOutlined from '@mui/icons-material/SettingsOutlined';
import SpaceDashboardOutlined from '@mui/icons-material/SpaceDashboardOutlined';
import ViewDayOutlined from '@mui/icons-material/ViewDayOutlined';
import AccountBar from '../../domains/accounts/ui/account-bar.js';
import { entities } from '../../domains/advertising/model.js';

const navigation = [
  { kind: 'campaigns', Icon: CampaignOutlined },
  { kind: 'adsets', Icon: LayersOutlined },
  { kind: 'ads', Icon: ViewDayOutlined },
];
const sections = [
  { slug: 'analytics', label: '성과 분석', Icon: BarChartRounded },
  { slug: 'connections', label: '비즈니스 연결', Icon: AccountTreeOutlined },
];
const navigationButton = { borderRadius: 6, minHeight: 48, justifyContent: { xs: 'flex-start', md: 'center', lg: 'flex-start' },
  px: { xs: 2, md: 1, lg: 2 } };
const navigationIcon = { minWidth: { xs: 36, md: 0, lg: 36 }, color: 'inherit' };
const navigationText = { display: { xs: 'block', md: 'none', lg: 'block' } };

export default function WorkspaceShell({ kind, section, locked, onNavigate, account, accounts, aliases, onAccount, onSettings, children }) {
  const desktop = useMediaQuery(theme => theme.breakpoints.up('md'));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigationId = useId();
  function navigate(next) {
    onNavigate(next);
    setDrawerOpen(false);
  }

  function settings() {
    setDrawerOpen(false);
    onSettings();
  }

  return <Box sx={{ display: 'grid', minHeight: '100dvh', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '76px minmax(0, 1fr)', lg: '208px minmax(0, 1fr)' } }}>
    <Drawer variant={desktop ? 'permanent' : 'temporary'} open={desktop || drawerOpen} onClose={() => setDrawerOpen(false)}
      sx={{ '& .MuiDrawer-paper': { width: { xs: 280, md: 76, lg: 208 }, bgcolor: 'background.paper',
        borderRight: '1px solid', borderColor: 'divider', boxSizing: 'border-box', display: { xs: drawerOpen ? 'flex' : 'none', md: 'flex' } } }}>
      <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', px: { xs: 2, md: 2.125 }, minHeight: 68 }}>
        <Avatar variant="rounded" sx={{ bgcolor: 'primary.main', width: 40, height: 40, flexShrink: 0, borderRadius: 2.5 }}><SpaceDashboardOutlined fontSize="small" /></Avatar>
        <Typography sx={{ fontWeight: 800, letterSpacing: '-.035em', display: { xs: 'block', md: 'none', lg: 'block' } }}>메타 광고 관리</Typography>
        {!desktop && <IconButton aria-label="메뉴 닫기" onClick={() => setDrawerOpen(false)} sx={{ ml: 'auto !important' }}><CloseRounded /></IconButton>}
      </Stack>
      <Box component="nav" id={navigationId} aria-label="광고 관리" sx={{ px: 1.25, py: 2, flex: 1 }}>
        <List disablePadding>
          {navigation.map(({ kind: route, Icon }) => {
            const label = entities[route].title;
            return <ListItem key={route} disablePadding sx={{ mb: .5 }}>
              <Tooltip title={label} placement="right" disableHoverListener={!desktop}>
                <ListItemButton selected={kind === route} aria-label={label} aria-current={kind === route ? 'page' : undefined}
                  disabled={locked && kind !== route} {...(onNavigate ? { onClick: () => navigate(route) } :
                    { component: Link, href: route === 'campaigns' ? '/' : `/?level=${route}` })}
                  sx={navigationButton}>
                  <ListItemIcon sx={navigationIcon}><Icon fontSize="small" /></ListItemIcon>
                  <ListItemText primary={label} slotProps={{ primary: { variant: 'body2', fontWeight: kind === route ? 750 : 600 } }}
                    sx={navigationText} />
                </ListItemButton>
              </Tooltip>
            </ListItem>;
          })}
          {sections.map(({ slug, label, Icon }, index) => <ListItem key={slug} disablePadding sx={{ mt: index === 0 ? 2 : .5 }}>
            <Tooltip title={label} placement="right" disableHoverListener={!desktop}>
              <ListItemButton component={Link} href={`/${slug}`} selected={section === slug}
                aria-current={section === slug ? 'page' : undefined} aria-label={label}
                onClick={() => setDrawerOpen(false)} sx={navigationButton}>
                <ListItemIcon sx={navigationIcon}><Icon fontSize="small" /></ListItemIcon>
                <ListItemText primary={label} slotProps={{ primary: { variant: 'body2' } }} sx={navigationText} />
              </ListItemButton>
            </Tooltip>
          </ListItem>)}
        </List>
      </Box>
      {onSettings && <List disablePadding sx={{ px: 1.25, pb: 2, borderTop: '1px solid', borderColor: 'divider', pt: 1 }}>
        <ListItem disablePadding>
          <Tooltip title="광고 계정 관리" placement="right" disableHoverListener={!desktop}>
            <ListItemButton aria-label="광고 계정 관리" onClick={settings} disabled={!account || locked} sx={navigationButton}>
              <ListItemIcon sx={navigationIcon}><SettingsOutlined fontSize="small" /></ListItemIcon>
              <ListItemText primary="광고 계정 관리" slotProps={{ primary: { variant: 'body2' } }} sx={navigationText} />
            </ListItemButton>
          </Tooltip>
        </ListItem>
      </List>}
    </Drawer>
    <Box sx={{ gridColumn: { xs: 1, md: 2 }, minWidth: 0 }}>
      <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
        <Toolbar disableGutters sx={{ gap: { xs: .5, sm: 1.5 }, px: { xs: 1, sm: 2.5, lg: 3.5 }, minHeight: { xs: 60, sm: 68 } }}>
          <IconButton aria-label="메뉴 열기" aria-expanded={drawerOpen} aria-controls={drawerOpen ? navigationId : undefined}
            onClick={() => setDrawerOpen(true)} sx={{ display: { md: 'none' }, width: 44, height: 44 }}><MenuRounded /></IconButton>
          <Typography noWrap sx={{ mr: 'auto', fontSize: { xs: '.875rem', sm: '1rem' }, fontWeight: 800, letterSpacing: '-.035em' }}>
            <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>메타 광고 관리</Box>
            <Box component="span" sx={{ display: { sm: 'none' } }}>광고 관리</Box>
          </Typography>
          <AccountBar account={account} accounts={accounts} aliases={aliases} locked={locked} onSelect={onAccount} />
          <Button component={Link} href="/login" variant="text" aria-label="로그인 화면" sx={{ minWidth: 44, minHeight: 44, px: { xs: 1, sm: 1.25 }, gap: .75 }}>
            <LoginRounded fontSize="small" /><Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>로그인</Box>
          </Button>
        </Toolbar>
      </AppBar>
      {children}
    </Box>
  </Box>;
}
