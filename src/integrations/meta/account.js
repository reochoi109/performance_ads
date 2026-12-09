import 'server-only';
import { createHash } from 'node:crypto';
import { RequestError } from '../../shared/http/request-error.js';

const ttl = 60_000;
const maxEntries = 300;
const cache = new Map();

export function metaAccount(requestedId) {
  const token = process.env.META_ACCESS_TOKEN?.trim();
  const defaultId = process.env.META_AD_ACCOUNT_ID?.trim().replace(/^act_/, '');
  const registered = new Map();
  const validId = id => /^\d{1,30}$/.test(id || '');
  const version = process.env.META_API_VERSION || 'v27.0';
  if (validId(defaultId)) registered.set(defaultId, '');
  if (process.env.META_AD_ACCOUNTS?.trim()) {
    try {
      const configured = JSON.parse(process.env.META_AD_ACCOUNTS);
      if (!configured || typeof configured !== 'object' || Array.isArray(configured)) throw new Error();
      for (const [key, alias] of Object.entries(configured)) {
        const id = key.replace(/^act_/, '');
        if (!validId(id) || typeof alias !== 'string') throw new Error();
        registered.set(id, alias.trim());
      }
    } catch { throw new RequestError('META_AD_ACCOUNTS에 광고 계정 ID와 별칭을 JSON 객체로 입력하세요.', 503); }
  }
  if (!token || !registered.size || !/^v\d+\.\d+$/.test(version)) {
    throw new RequestError('.env.local에 META_ACCESS_TOKEN과 광고 계정 ID를 설정하세요.', 503);
  }
  const id = requestedId ?? registered.keys().next().value;
  if (!registered.has(id)) throw new RequestError('등록된 광고 계정만 선택할 수 있습니다.', 403);
  const accounts = Array.from(registered, ([id, alias]) => ({ id, alias }));
  const scope = `${version}:${id}:${createHash('sha256').update(token).digest('hex')}:`;

  function invalidate() {
    for (const key of cache.keys()) if (key.startsWith(scope)) cache.delete(key);
  }

  async function fetchMeta(path, method, params) {
    const url = new URL(`https://graph.facebook.com/${version}/${path}`);
    const encoded = new URLSearchParams(Object.entries(params).map(([key, value]) =>
      [key, typeof value === 'string' ? value : JSON.stringify(value)]));
    if (method === 'GET') url.search = encoded;
    let response;
    try {
      response = await fetch(url, { method, body: method === 'POST' ? encoded : undefined,
        cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(20000),
        headers: { Authorization: `Bearer ${token}` } });
    } catch { throw new RequestError('Meta 연결에 실패했습니다. 저장 요청이었다면 광고 관리자에서 결과를 먼저 확인하세요.', 502); }
    const data = await response.json().catch(() => null);
    if (data?.error) {
      const { code, error_subcode, error_user_msg, message } = data.error;
      const detail = String(error_user_msg || message || '요청 실패').replaceAll(token, '[숨김]');
      throw new RequestError(`Meta ${code ?? response.status}${error_subcode ? `/${error_subcode}` : ''} · ${detail}`,
        response.status === 429 ? 429 : response.status >= 500 ? 502 : 400);
    }
    if (!response.ok || !data) throw new RequestError('Meta가 요청 결과를 반환하지 않았습니다.', 502);
    return data;
  }

  async function request(path, method = 'GET', params = {}, { fresh = false } = {}) {
    if (method !== 'GET') {
      try { return await fetchMeta(path, method, params); }
      finally { invalidate(); }
    }
    const key = `${scope}${path}?${JSON.stringify(params)}`;
    const existing = cache.get(key);
    if (existing?.pending && (!fresh || existing.fresh)) return existing.promise;
    if (!fresh && existing?.expires > Date.now()) return existing.promise;
    const entry = { pending: true, fresh, expires: 0, promise: null };
    entry.promise = fetchMeta(path, method, params).then(data => {
      entry.pending = false;
      entry.expires = Date.now() + ttl;
      return data;
    }, error => {
      if (cache.get(key) === entry) cache.delete(key);
      throw error;
    });
    cache.delete(key);
    cache.set(key, entry);
    for (const [oldKey, oldEntry] of cache) {
      if ((!oldEntry.pending && oldEntry.expires <= Date.now()) || cache.size > maxEntries) cache.delete(oldKey);
    }
    return entry.promise;
  }
  return { id, edge: `act_${id}`, request, accounts };
}
