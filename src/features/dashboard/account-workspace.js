'use client';

import { useEffect, useState } from 'react';
import { Alert, Box, LinearProgress } from '@mui/material';
import WorkspaceShell from './workspace-shell.js';
import AccountSettings from '../../domains/accounts/ui/account-settings.js';
import { readAccountPreferences, rememberAccount, rememberAliases } from '../../domains/accounts/preferences.js';
import api from '../../domains/advertising/client.js';

export default function AccountWorkspace({ section, children }) {
  const [workspace, setWorkspace] = useState(null);
  const [error, setError] = useState('');
  const [settings, setSettings] = useState(null);
  const [settingsError, setSettingsError] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    let active = true;
    api({ kind: 'accounts' }).then(data => {
      if (!active) return;
      const preferences = readAccountPreferences();
      const account = data.items.some(item => item.id === preferences.accountId) ? preferences.accountId : data.account;
      setWorkspace({ account, accounts: data.items, aliases: preferences.aliases });
    }).catch(failure => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, []);

  function selectAccount(account) {
    rememberAccount(account);
    setWorkspace(previous => ({ ...previous, account }));
  }

  async function openSettings() {
    setShowSettings(true);
    setSettings(null);
    setSettingsError('');
    try { setSettings(await api({ kind: 'account-settings', accountId: workspace.account })); }
    catch (failure) { setSettingsError(failure.message); }
  }

  return <WorkspaceShell section={section} {...workspace} onAccount={selectAccount} onSettings={openSettings}>
    <Box component="main" sx={{ maxWidth: 1720, mx: 'auto', px: { xs: 1.5, sm: 2.5, lg: 3 }, py: { xs: 2.25, md: 3.5 }, minWidth: 0 }}>
      {error && <Alert severity="error">{error}</Alert>}
      {!workspace && !error && <LinearProgress aria-label="광고 계정 불러오는 중" />}
      {workspace && children({ ...workspace, selectAccount })}
      {showSettings && <AccountSettings accounts={workspace.accounts} aliases={workspace.aliases} data={settings} error={settingsError}
        onClose={() => setShowSettings(false)} onSave={draft => {
          const aliases = rememberAliases(draft);
          setWorkspace(previous => ({ ...previous, aliases }));
          setShowSettings(false);
        }} />}
    </Box>
  </WorkspaceShell>;
}
