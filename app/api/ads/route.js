import { metaAccount } from '../../../src/integrations/meta/account.js';
import { RequestError } from '../../../src/shared/http/request-error.js';
import { listAccounts, readAccountSettings } from '../../../src/domains/accounts/server/accounts.js';
import { isMetaId } from '../../../src/domains/advertising/model.js';
import { readAdvertising } from '../../../src/domains/advertising/server/reads.js';
import { bulkChange, createAdvertising, deleteAdvertising, updateAdvertising } from '../../../src/domains/advertising/server/mutations.js';
import { readPixels } from '../../../src/domains/measurement/server/pixels.js';
import { readAnalytics, readBreakdown } from '../../../src/domains/reporting/server/analytics.js';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const response = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const failure = error => response({ error: error.status ? error.message : '요청을 처리하지 못했습니다.' }, error.status || 500);

export async function GET(request) {
  try {
    const params = new URL(request.url).searchParams;
    const account = metaAccount(params.get('accountId'));
    const kind = params.get('kind') || 'campaigns';
    const options = { fresh: params.get('fresh') === '1' };
    if (kind === 'accounts') return response(await listAccounts(account, options));
    if (kind === 'account-settings') return response(await readAccountSettings(account, options));
    if (kind === 'pixels') return response(await readPixels(account, params, options));
    if (kind === 'analytics') return response(await readAnalytics(account, params, options));
    if (kind === 'analytics-breakdown') return response(await readBreakdown(account, params, options));
    return response(await readAdvertising(account, kind, params, options));
  } catch (error) { return failure(error); }
}

async function mutate(request, method) {
  try {
    const host = request.headers.get('host') || new URL(request.url).host;
    const localHost = /^(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(host);
    if (!localHost || request.headers.get('origin') !== `http://${host}` || !request.headers.get('content-type')?.startsWith('application/json')) {
      throw new RequestError('이 관리 화면에서 시작한 요청만 처리합니다.', 403);
    }
    const requestData = await request.json().catch(() => { throw new RequestError('요청 본문을 읽을 수 없습니다.'); });
    const { kind, id, ids, parent, values, accountId } = requestData || {};
    if (!isMetaId(accountId)) throw new RequestError('광고 계정을 선택하세요.', 409);
    const account = metaAccount(accountId);
    if (method === 'POST') return response(await createAdvertising(account, kind, parent, values), 201);
    if (method === 'DELETE') return response(await deleteAdvertising(account, kind, id));
    if (ids !== undefined) return response(await bulkChange(account, kind, ids, values));
    return response(await updateAdvertising(account, kind, id, values));
  } catch (error) { return failure(error); }
}

export const POST = request => mutate(request, 'POST');
export const PATCH = request => mutate(request, 'PATCH');
export const DELETE = request => mutate(request, 'DELETE');
