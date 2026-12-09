import { bookingReportRow, validReportDate } from './metrics.js';

export const analyticsLabels = {
  spend: '지출 금액', bookings: '웹사이트 예약', cost: '예약당 비용', roas: '웹 구매 ROAS',
  impressions: '노출', reach: '도달', frequency: '빈도', clicks: '링크 클릭', ctr: '링크 CTR',
  cpc: '링크 CPC', cpm: 'CPM', landingViews: '랜딩 페이지 조회', purchaseValue: '웹 구매 전환 가치',
};

export const breakdownLabels = {
  publisher_platform: '노출 플랫폼', country: '국가', age: '연령', gender: '성별', cta: 'CTA 유형',
};

const rolling = { last_7d: 7, last_14d: 14, last_30d: 30 };
const dayMs = 86_400_000;
const number = value => value != null && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null;
const ratio = (numerator, denominator, scale = 1) => numerator != null && denominator > 0 ? numerator * scale / denominator : null;

export function shiftReportDay(date, days) {
  return new Date(Date.parse(date + 'T00:00:00Z') + dayMs * days).toISOString().slice(0, 10);
}

export function reportWindow(range, today) {
  const month = today.slice(0, 7) + '-01';
  const yesterday = shiftReportDay(today, -1);
  let { since, until } = range;
  switch (range.period) {
    case 'today': since = until = today; break;
    case 'yesterday': since = until = yesterday; break;
    case 'this_month': since = month; until = today; break;
    case 'last_month': until = shiftReportDay(month, -1); since = until.slice(0, 7) + '-01'; break;
    case 'custom': break;
    default:
      if (!Object.hasOwn(rolling, range.period)) return null;
      since = shiftReportDay(today, -rolling[range.period]); until = yesterday;
  }
  if (!validReportDate(since) || !validReportDate(until) || since > until || until > today) return null;
  const days = (Date.parse(until) - Date.parse(since)) / dayMs + 1;
  if (days > 90) return null;
  return { since, until, days, previous: { since: shiftReportDay(since, -days), until: shiftReportDay(since, -1) } };
}

function action(items, type) {
  return Array.isArray(items) ? number(items.find(item => item.action_type === type)?.value) : null;
}

export function normalizeAnalytics(row, { breakdown = false } = {}) {
  if (!row) return null;
  const spend = number(row.spend);
  const impressions = number(row.impressions);
  const clicks = number(row.inline_link_clicks);
  const hasActions = Array.isArray(row.actions) || Array.isArray(row.conversions);
  const bookings = breakdown && !hasActions ? null : bookingReportRow(row, 'account').bookings;
  const purchaseValue = action(row.action_values, 'offsite_conversion.fb_pixel_purchase');
  const websiteRoas = Array.isArray(row.website_purchase_roas) ? number(row.website_purchase_roas[0]?.value) : null;

  return {
    spend, impressions, clicks, bookings, purchaseValue,
    landingViews: action(row.actions, 'landing_page_view'),
    reach: number(row.reach), frequency: number(row.frequency),
    cost: ratio(spend, bookings), roas: ratio(purchaseValue, spend) ?? websiteRoas,
    cpc: ratio(spend, clicks), ctr: ratio(clicks, impressions, 100), cpm: ratio(spend, impressions, 1000),
  };
}

export function dailySeries(rows, window) {
  const byDate = new Map(rows.filter(row => validReportDate(row.date_start)).map(row => [row.date_start, normalizeAnalytics(row)]));
  return Array.from({ length: window.days }, (_, index) => {
    const date = shiftReportDay(window.since, index);
    return { date, ...byDate.get(date) };
  });
}

export function peakFor(points, metric) {
  return points.reduce((peak, point) => point[metric] != null && (!peak || point[metric] > peak[metric]) ? point : peak, null);
}

export function forecastFor(points, metric, today) {
  if (!['spend', 'bookings', 'clicks'].includes(metric)) return [];
  const index = points.findIndex(point => point.date === shiftReportDay(today, -1));
  const recent = index >= 6 ? points.slice(index - 6, index + 1) : [];
  if (recent.length !== 7 || recent.some(point => point[metric] == null)) return [];
  const mean = recent.reduce((sum, point) => sum + point[metric], 0) / recent.length;
  return Array.from({ length: 7 }, (_, offset) => ({ date: shiftReportDay(today, offset), [metric]: mean }));
}

export function periodChange(current, previous) {
  return current != null && previous > 0 ? (current - previous) / previous * 100 : null;
}

export function forecastScenario({ budget, cost, value }) {
  const dailyBudget = number(budget);
  const costPerBooking = number(cost);
  const valuePerBooking = number(value);
  if (dailyBudget == null || dailyBudget < 0 || !(costPerBooking > 0)) return null;
  const spend = dailyBudget * 7;
  const bookings = ratio(spend, costPerBooking);
  if (!Number.isFinite(spend) || !Number.isFinite(bookings)) return null;
  const roas = valuePerBooking != null && valuePerBooking >= 0 && spend > 0 ? ratio(valuePerBooking, costPerBooking) : null;
  return { spend, bookings, roas: Number.isFinite(roas) ? roas : null };
}

export function analyticsValue(key, value, currency) {
  if (value == null) return '—';
  if (['spend', 'cost', 'purchaseValue', 'cpc', 'cpm'].includes(key) && /^[A-Z]{3}$/.test(currency || '')) {
    return new Intl.NumberFormat('ko-KR', { style: 'currency', currency, maximumFractionDigits: currency === 'KRW' ? 0 : 2 }).format(value);
  }
  const formatted = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 }).format(value);
  return key === 'ctr' ? formatted + '%' : key === 'roas' || key === 'frequency' ? formatted + '×' : formatted;
}
