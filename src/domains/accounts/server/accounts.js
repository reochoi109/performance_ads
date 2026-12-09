import 'server-only';
import { metaAccount } from '../../../integrations/meta/account.js';
import { RequestError } from '../../../shared/http/request-error.js';
import { isMetaId } from '../../advertising/model.js';

function configuredPortfolios() {
  try {
    const data = JSON.parse(process.env.META_ACCOUNT_PORTFOLIOS || '{}');
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error();
    return new Map(Object.entries(data).map(([accountId, business]) => {
      if (!isMetaId(accountId) || !isMetaId(business?.id) || (business.name != null && typeof business.name !== 'string')) throw new Error();
      return [accountId, { id: business.id, name: business.name, source: 'configuration' }];
    }));
  } catch {
    throw new RequestError('META_ACCOUNT_PORTFOLIOS의 계정과 비즈니스 ID 매핑을 확인하세요.', 503);
  }
}

export async function listAccounts(account, options) {
  const items = await Promise.all(account.accounts.map(async entry => {
    if (entry.alias) return entry;
    const meta = await metaAccount(entry.id).request(`act_${entry.id}`, 'GET', { fields: 'name' }, options).catch(() => null);
    return { ...entry, name: meta?.name };
  }));
  return { account: account.id, items };
}

export async function readAccountSettings(account, options) {
  const configured = configuredPortfolios();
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
      const business = portfolio?.business || configured.get(entry.id);
      return { ...entry, details: base || business ? { ...base, business } : null, portfolioError: business ? undefined : portfolio?.error };
    }),
  ]);
  return { identity, items };
}
