import 'server-only';
import { RequestError } from '../../../shared/http/request-error.js';
import { breakdownLabels, dailySeries, normalizeAnalytics, reportWindow } from '../analytics.js';

const figures = 'spend,impressions,inline_link_clicks,reach,frequency,actions,conversions,action_values,website_purchase_roas';
const breakdownFigures = 'account_currency,spend,impressions,inline_link_clicks,actions,conversions';

function accountToday(timeZone) {
  try {
    const parts = new Intl.DateTimeFormat('en', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
    return `${values.year}-${values.month}-${values.day}`;
  }
  catch { return new Date().toISOString().slice(0, 10); }
}

async function scopeFor(account, params, options) {
  const accountInfo = await account.request(account.edge, 'GET', { fields: 'currency,timezone_name' }, options);
  const today = accountToday(accountInfo.timezone_name || 'UTC');
  const window = reportWindow({
    period: params.get('period') || 'last_30d', since: params.get('since'), until: params.get('until'),
  }, today);
  if (!window) throw new RequestError('오늘까지의 기간을 최대 90일 이내로 선택하세요.');
  const request = (dates, query) => account.request(`${account.edge}/insights`, 'GET', {
    time_range: { since: dates.since, until: dates.until }, level: 'account', ...query,
  }, options);
  return { accountInfo, today, window, request };
}

export async function readAnalytics(account, params, options) {
  const { accountInfo, today, window, request } = await scopeFor(account, params, options);
  const fields = `account_currency,date_start,date_stop,${figures}`;
  const [daily, totals, previous] = await Promise.all([
    request(window, { fields, time_increment: '1', limit: '100' }),
    request(window, { fields, limit: '1' }),
    request(window.previous, { fields, limit: '1' }),
  ]);
  if (daily.paging?.next) throw new RequestError('일별 성과를 모두 불러오지 못했습니다. 조회 기간을 줄여 주세요.', 502);
  return {
    points: dailySeries(daily.data || [], window), totals: normalizeAnalytics(totals.data?.[0]),
    previous: normalizeAnalytics(previous.data?.[0]), currency: accountInfo.currency || totals.data?.[0]?.account_currency,
    timeZone: accountInfo.timezone_name, today, window,
  };
}

export async function readBreakdown(account, params, options) {
  const dimension = params.get('dimension');
  if (!Object.hasOwn(breakdownLabels, dimension)) throw new RequestError('성과 구분을 선택하세요.');
  const { window, request } = await scopeFor(account, params, options);
  if (dimension === 'cta') return readCtaBreakdown(account, window, request, options);
  const after = params.get('after');
  if (after && after.length > 2000) throw new RequestError('성과 페이지를 다시 조회하세요.');
  const result = await request(window, { breakdowns: dimension, limit: '100', fields: breakdownFigures, ...(after ? { after } : {}) });
  return {
    rows: (result.data || []).map(row => ({ label: row[dimension] || '미확인', ...normalizeAnalytics(row, { breakdown: true }) })),
    after: result.paging?.next ? result.paging.cursors?.after || null : null,
  };
}

const nextCursor = result => result.paging?.next ? result.paging.cursors?.after : null;

async function collectPages(read, maxPages) {
  const rows = [];
  let after = null;
  for (let index = 0; index < maxPages; index++) {
    const result = await read(after);
    rows.push(...(result.data || []));
    after = nextCursor(result);
    if (!after) break;
  }
  return { rows, truncated: !!after };
}

async function readCtaBreakdown(account, window, request, options) {
  const [report, ads] = await Promise.all([
    collectPages(after => request(window, { level: 'ad', fields: `ad_id,${breakdownFigures}`, limit: '100', ...(after ? { after } : {}) }), 5),
    collectPages(after => account.request(`${account.edge}/ads`, 'GET', {
      fields: 'id,creative{call_to_action_type}', limit: '100', ...(after ? { after } : {}),
    }, options), 5),
  ]);
  const types = new Map(ads.rows.map(ad => [ad.id, ad.creative?.call_to_action_type]));
  const groups = new Map();
  const additive = ['spend', 'impressions', 'clicks', 'bookings'];
  for (const ad of report.rows) {
    const label = types.get(ad.ad_id) || '미확인';
    if (!groups.has(label)) groups.set(label, { label, ads: 0 });
    const group = groups.get(label);
    const metrics = normalizeAnalytics(ad, { breakdown: true });
    group.ads++;
    for (const key of additive) if (metrics[key] != null) group[key] = (group[key] || 0) + metrics[key];
  }
  return { truncated: report.truncated || ads.truncated, rows: [...groups.values()].map(group => ({
    ...group,
    ctr: group.impressions > 0 && group.clicks != null ? 100 * group.clicks / group.impressions : null,
    cost: group.bookings > 0 && group.spend != null ? group.spend / group.bookings : null,
  })) };
}
