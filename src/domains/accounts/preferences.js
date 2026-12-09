const accountKey = 'meta-ads-account';
const aliasesKey = 'meta-ads-aliases';

export function readAccountPreferences() {
  try {
    const accountId = localStorage.getItem(accountKey);
    const stored = JSON.parse(localStorage.getItem(aliasesKey) || '{}');
    const aliases = stored && typeof stored === 'object' && !Array.isArray(stored)
      ? Object.fromEntries(Object.entries(stored).filter(([, value]) => typeof value === 'string')) : {};
    return { accountId, aliases };
  } catch {
    return { accountId: null, aliases: {} };
  }
}

export function rememberAccount(accountId) {
  try { localStorage.setItem(accountKey, accountId); } catch { /* Preferences are optional. */ }
}

export function rememberAliases(draft) {
  const aliases = Object.fromEntries(Object.entries(draft).map(([id, value]) => [id, value.trim()]).filter(([, value]) => value));
  try { localStorage.setItem(aliasesKey, JSON.stringify(aliases)); } catch { /* Applies for this session. */ }
  return aliases;
}
