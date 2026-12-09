import 'server-only';
import { metaAccount } from '../../../integrations/meta/account.js';

export async function listAccounts(account, options) {
  const items = await Promise.all(account.accounts.map(async entry => {
    if (entry.alias) return entry;
    const meta = await metaAccount(entry.id).request(`act_${entry.id}`, 'GET', { fields: 'name' }, options).catch(() => null);
    return { ...entry, name: meta?.name };
  }));
  return { account: account.id, items };
}

export async function readAccountSettings(account, options) {
  const [identity, ...items] = await Promise.all([
    account.request('me', 'GET', { fields: 'id,name' }, options).catch(() => null),
    ...account.accounts.map(async entry => {
      const selected = metaAccount(entry.id);
      const [base, portfolio] = await Promise.all([
        selected.request(selected.edge, 'GET', { fields: 'name,currency,timezone_name' }, options).catch(() => null),
        selected.request(selected.edge, 'GET', { fields: 'business{id,name}' }, options).catch(error => ({
          error: error.message.includes('business_management') ? 'business_management 권한 필요' : 'Meta에서 조회할 수 없음',
        })),
      ]);
      return { ...entry, details: base ? { ...base, business: portfolio.business } : null, portfolioError: portfolio.error };
    }),
  ]);
  return { identity, items };
}
