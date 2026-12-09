import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dailySeries, forecastFor, forecastScenario, normalizeAnalytics, peakFor, periodChange, reportWindow } from '../src/domains/reporting/analytics.js';
import { GET } from '../app/api/ads/route.js';

test('report windows use complete rolling days and an equally long previous period', () => {
  const today = '2026-12-09';
  assert.deepEqual(reportWindow({ period: 'last_7d' }, today), {
    since: '2026-12-02', until: '2026-12-08', days: 7, previous: { since: '2026-11-25', until: '2026-12-01' },
  });
  assert.equal(reportWindow({ period: 'custom', since: '2026-01-01', until: today }, today), null);
  assert.equal(reportWindow({ period: 'custom', since: '2026-12-09', until: '2026-12-10' }, today), null);
});

test('analytics uses website purchase and booking values and keeps missing metrics distinct from zero', () => {
  const row = normalizeAnalytics({
    spend: '100', impressions: '1000', inline_link_clicks: '50',
    conversions: [{ action_type: 'schedule_website', value: '5' }],
    actions: [{ action_type: 'landing_page_view', value: '30' }],
    action_values: [{ action_type: 'purchase', value: '400' }, { action_type: 'offsite_conversion.fb_pixel_purchase', value: '250' }],
  });
  assert.deepEqual([row.bookings, row.cost, row.ctr, row.cpc, row.purchaseValue, row.roas, row.landingViews], [5, 20, 5, 2, 250, 2.5, 30]);
  assert.equal(normalizeAnalytics({ spend: '10', impressions: '20' }).roas, null);
  assert.equal(normalizeAnalytics({ spend: '10' }, { breakdown: true }).bookings, null);
  assert.equal(periodChange(200, 100), 100);
  assert.equal(periodChange(20, 0), null);
});

test('forecasts need seven complete recent days and never include partial current-day data', () => {
  const today = '2026-12-09';
  const dates = reportWindow({ period: 'custom', since: '2026-12-02', until: today }, today);
  const samples = Array.from({ length: 8 }, (_, index) => ({ date_start: `2026-12-0${index + 2}`, spend: index === 7 ? 99 : index + 1 }));
  const points = dailySeries(samples, dates);
  assert.equal(peakFor(points, 'spend').spend, 99);
  const prediction = forecastFor(points, 'spend', today);
  assert.equal(prediction.length, 7);
  assert.deepEqual(prediction[0], { date: today, spend: 4 });
  assert.deepEqual(forecastFor(dailySeries(samples.slice(1), dates), 'spend', today), []);
  assert.deepEqual(forecastFor(points, 'roas', today), []);
});

test('scenario estimates clearly separate conversion cost and optional revenue', () => {
  assert.deepEqual(forecastScenario({ budget: '20000', cost: '10000', value: '30000' }), { spend: 140000, bookings: 14, roas: 3 });
  assert.deepEqual(forecastScenario({ budget: '0', cost: '10000' }), { spend: 0, bookings: 0, roas: null });
  assert.equal(forecastScenario({ budget: '20000', cost: '0' }), null);
});

test('analytics uses account-level daily and period queries and joins CTA by ad ID', async t => {
  process.env.META_ACCESS_TOKEN = 'analytics-test';
  process.env.META_AD_ACCOUNT_ID = '820';
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const segments = url.pathname.split('/');
    assert.equal(segments[2], 'act_820');
    if (segments.length === 3) return Response.json({ currency: 'KRW', timezone_name: 'Asia/Seoul' });
    const params = Object.fromEntries(url.searchParams);
    calls.push([segments.at(-1), params]);
    if (segments.at(-1) === 'ads') return Response.json({ data: [{ id: '920', creative: { call_to_action_type: 'BOOK_NOW' } }] });
    if (params.level === 'ad') return Response.json({ data: [{ ad_id: '920', spend: '50', impressions: '800', inline_link_clicks: '20' }] });
    return Response.json({ data: [{ date_start: JSON.parse(params.time_range).since, spend: '100' }] });
  });
  const endpoint = 'http://localhost:3000/api/ads?period=custom&since=2026-01-01&until=2026-01-07';
  const report = await (await GET(new Request(endpoint + '&kind=analytics'))).json();
  assert.equal(report.points.length, 7);
  assert.equal(report.points[1].spend, undefined);
  assert.equal(report.totals.spend, 100);
  assert.equal(report.window.previous.until, '2025-12-31');
  assert.equal(calls.filter(([, params]) => params.time_increment === '1').length, 1);
  const cta = await (await GET(new Request(endpoint + '&kind=analytics-breakdown&dimension=cta'))).json();
  assert.deepEqual(cta.rows, [{ label: 'BOOK_NOW', ads: 1, spend: 50, impressions: 800, clicks: 20, ctr: 2.5, cost: null }]);
  assert.equal((await GET(new Request(endpoint + '&kind=analytics-breakdown&dimension=invalid'))).status, 400);
});
