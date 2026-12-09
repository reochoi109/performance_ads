import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GET, POST, PATCH, DELETE } from '../app/api/ads/route.js';
import { metaAccount } from '../src/integrations/meta/account.js';
import { bookingReportRow, validReportDate } from '../src/domains/reporting/metrics.js';

test('CRUD stays in the configured account and uses the right Meta operations', async t => {
  process.env.META_ACCESS_TOKEN = 'test-only-token';
  process.env.META_AD_ACCOUNT_ID = '101';
  const campaign = { id: '201', account_id: '101', name: '지점 캠페인', objective: 'OUTCOME_SALES', status: 'PAUSED' };
  const adset = { id: '301', account_id: '101', campaign_id: '201', name: '안양', status: 'PAUSED' };
  const ad = { id: '401', account_id: '101', adset_id: '301', name: '안양 광고', status: 'PAUSED' };
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.origin, 'https://graph.facebook.com');
    assert.equal(options.headers.Authorization, 'Bearer test-only-token');
    const path = url.pathname.replace(/^\/v\d+\.\d+\//, '');
    const payload = Object.fromEntries(options.body || url.searchParams);
    calls.push({ path, method: options.method, payload });
    if (options.method !== 'GET') return Response.json({ id: '501', success: true });
    const items = { 'act_101/campaigns': [campaign], '201/adsets': [adset], '301/ads': [ad] };
    const nodes = { '201': campaign, '301': adset, '401': ad, '999': { ...ad, id: '999', account_id: '102' } };
    assert.ok(Object.hasOwn(items, path) || Object.hasOwn(nodes, path), path);
    return Response.json(items[path] ? { data: items[path] } : nodes[path]);
  });
  const root = 'http://127.0.0.1:3000';
  const path = `${root}/api/ads`;
  const send = (method, body, origin = root) => new Request('http://localhost:3000/api/ads', { method,
    headers: { Origin: origin, Host: new URL(root).host, 'Content-Type': 'application/json' }, body: JSON.stringify({ accountId: '101', ...body }) });

  for (const [kind, parent, item] of [['campaigns', '', campaign], ['adsets', '201', adset], ['ads', '301', ad]]) {
    const listed = await GET(new Request(`${path}?kind=${kind}${parent ? `&parent=${parent}` : ''}`));
    assert.deepEqual((await listed.json()).items, [item]);
  }
  const creates = [
    ['campaigns', null, { name: '신규 캠페인', objective: 'OUTCOME_SALES' }, null],
    ['adsets', '201', { name: '신규 세트', billing_event: 'IMPRESSIONS', optimization_goal: 'OFFSITE_CONVERSIONS',
      targeting: { geo_locations: { custom_locations: [{ latitude: 37.4, longitude: 126.9, radius: 7, distance_unit: 'kilometer' }] } } }, 'campaign_id'],
    ['ads', '301', { name: '신규 광고', creative: { creative_id: '901' } }, 'adset_id'],
  ];
  for (const [kind, parent, values, parentField] of creates) {
    const created = await POST(send('POST', { kind, parent, values }));
    assert.equal(created.status, 201);
    assert.equal(calls.at(-1).path, `act_101/${kind}`);
    assert.equal(calls.at(-1).payload.status, 'PAUSED');
    if (parentField) assert.equal(calls.at(-1).payload[parentField], parent);
    if (values.targeting) assert.deepEqual(JSON.parse(calls.at(-1).payload.targeting), values.targeting);
  }
  assert.equal((await PATCH(send('PATCH', { kind: 'adsets', id: '301', values: { daily_budget: '20000' } }))).status, 200);
  assert.deepEqual(calls.at(-1), { path: '301', method: 'POST', payload: { daily_budget: '20000' } });
  assert.equal((await PATCH(send('PATCH', { kind: 'adsets', id: '301', values: { status: 'PAUSED' } }))).status, 200);
  assert.deepEqual(calls.at(-1), { path: '301', method: 'POST', payload: { status: 'PAUSED' } });
  const status = await GET(new Request(`${path}?kind=adsets&id=301&statusOnly=1`));
  assert.equal((await status.json()).item.status, 'PAUSED');
  assert.equal(calls.at(-1).payload.fields, 'id,account_id,status,effective_status,campaign_id');
  assert.equal((await DELETE(send('DELETE', { kind: 'ads', id: '401' }))).status, 200);
  assert.equal(calls.at(-1).method, 'DELETE');
  assert.equal((await DELETE(send('DELETE', { kind: 'ads', id: '999' }))).status, 404);
  assert.equal(calls.at(-1).method, 'GET');
  const count = calls.length;
  assert.equal((await DELETE(send('DELETE', { kind: 'ads', id: '401' }, 'https://example.com'))).status, 403);
  assert.equal(calls.length, count);
});

test('read cache shares in-flight reads, bypasses on refresh and invalidates after writes', async t => {
  process.env.META_ACCESS_TOKEN = 'cache-test-token';
  process.env.META_AD_ACCOUNT_ID = '102';
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => Response.json({ value: ++calls }));
  const { request } = metaAccount();
  const path = 'act_102/campaigns';
  const read = () => request(path);
  assert.deepEqual(await Promise.all([read(), read()]), [{ value: 1 }, { value: 1 }]);
  assert.deepEqual(await read(), { value: 1 });
  assert.deepEqual(await request(path, 'GET', {}, { fresh: true }), { value: 2 });
  assert.deepEqual(await read(), { value: 2 });
  await request(path, 'POST', { name: 'test' });
  assert.deepEqual(await read(), { value: 4 });

  process.env.META_ACCESS_TOKEN = 'other-test-token';
  assert.deepEqual(await metaAccount().request(path), { value: 5 });
});

test('switches between registered accounts and rejects unregistered account IDs', async t => {
  process.env.META_ACCESS_TOKEN = 'switch-test-token';
  process.env.META_AD_ACCOUNT_ID = '101';
  process.env.META_AD_ACCOUNTS = '{"102":"테스트 계정"}';
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push([url.pathname.split('/').at(-2), options.method]);
    return Response.json(options.method === 'GET' ? { data: [] } : { id: '601' });
  });
  const path = 'http://127.0.0.1:3000/api/ads';
  try {
    assert.equal((await (await GET(new Request(`${path}?accountId=102`))).json()).account, '102');
    const post = await POST(new Request(path, { method: 'POST', headers: { Origin: 'http://127.0.0.1:3000', 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountId: '102', kind: 'campaigns', values: { name: '테스트', objective: 'OUTCOME_SALES' } }) }));
    assert.equal(post.status, 201);
    assert.equal((await GET(new Request(`${path}?accountId=999`))).status, 403);
    assert.deepEqual(calls, [['act_102', 'GET'], ['act_102', 'POST']]);
  } finally { delete process.env.META_AD_ACCOUNTS; }
});

test('booking report uses website conversions once and leaves cost empty at zero', () => {
  const base = { ad_id: '501', ad_name: '테스트 광고', spend: '37812', reach: '1100', impressions: '1234', frequency: '1.1218' };
  const row = bookingReportRow({ ...base, conversions: [
    { action_type: 'schedule_total', value: '11' }, { action_type: 'schedule_website', value: '9' },
  ], actions: [{ action_type: 'offsite_conversion.fb_pixel_schedule', value: '9' }] }, 'ad');
  assert.equal(row.bookings, 9);
  assert.equal(row.cost, 37812 / 9);
  assert.deepEqual([row.reach, row.impressions, row.frequency], [1100, 1234, 1.1218]);
  assert.equal(bookingReportRow({ ...base, conversions: [{ action_type: 'schedule_total', value: '3' }] }, 'ad').cost, null);
  assert.equal(bookingReportRow({ ...base, actions: [{ action_type: 'offsite_conversion.fb_pixel_schedule', value: '2' }] }, 'ad').bookings, 2);
  assert.equal(validReportDate('2026-02-30'), false);
  assert.equal(validReportDate('2026-02-28'), true);
});

test('bulk edits affect only selected compatible objects in the current account', async t => {
  process.env.META_ACCESS_TOKEN = 'bulk-test-token';
  process.env.META_AD_ACCOUNT_ID = '101';
  const adSets = {
    301: { id: '301', account_id: '101', campaign_id: '201', status: 'ACTIVE', daily_budget: '1000' },
    302: { id: '302', account_id: '101', campaign_id: '201', status: 'PAUSED', lifetime_budget: '2000' },
    303: { id: '303', account_id: '102', campaign_id: '202', status: 'ACTIVE', daily_budget: '1000' },
    304: { id: '304', account_id: '101', campaign_id: '201', status: 'ACTIVE', daily_budget: '1000' },
    401: { id: '401', account_id: '101', adset_id: '301', status: 'ACTIVE', effective_status: 'ACTIVE' },
    402: { id: '402', account_id: '101', adset_id: '301', status: 'ACTIVE', effective_status: 'ACTIVE' },
  };
  const writes = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const id = url.pathname.split('/').at(-1);
    assert.ok(adSets[id]);
    if (options.method === 'POST') {
      const changes = Object.fromEntries(options.body);
      writes.push([id, changes]);
      Object.assign(adSets[id], changes);
      if (changes.status) adSets[id].effective_status = changes.status;
      return Response.json({ success: true });
    }
    return Response.json(adSets[id]);
  });
  const root = 'http://127.0.0.1:3000';
  async function bulk(kind, ids, values) {
    return PATCH(new Request(`${root}/api/ads`, { method: 'PATCH', headers: { Origin: root, 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountId: '101', kind, ids, values }) }));
  }
  const budget = await (await bulk('adsets', ['301', '301', '302', '303'], { daily_budget: '7000' })).json();
  assert.deepEqual(budget.results.map(row => [row.id, !!row.error]), [['301', false], ['302', true], ['303', true]]);
  assert.deepEqual(writes, [['301', { daily_budget: '7000' }]]);
  const paused = await (await bulk('ads', ['401', '402'], { status: 'PAUSED' })).json();
  assert.deepEqual(paused.results.map(row => [row.id, row.item.status, row.item.effective_status]), [['401', 'PAUSED', 'PAUSED'], ['402', 'PAUSED', 'PAUSED']]);
  assert.equal(writes.length, 3);
  assert.equal((await bulk('ads', ['401'], { daily_budget: '1000' })).status, 400);
  assert.equal(adSets[304].daily_budget, '1000');
});

test('account insights select each object level and filter to the visible IDs', async t => {
  process.env.META_ACCESS_TOKEN = 'insights-test-token';
  process.env.META_AD_ACCOUNT_ID = '101';
  t.mock.method(globalThis, 'fetch', async url => {
    assert.match(url.pathname, /\/act_101\/insights$/);
    const level = url.searchParams.get('level');
    assert.deepEqual(JSON.parse(url.searchParams.get('filtering')), [{ field: `${level}.id`, operator: 'IN', value: ['301', '401'] }]);
    assert.deepEqual(JSON.parse(url.searchParams.get('time_range')), { since: '2026-11-09', until: '2026-12-08' });
    return Response.json({ data: [{ [`${level}_id`]: '301', spend: '1200', conversions: [{ action_type: 'schedule_website', value: '3' }] }] });
  });
  for (const kind of ['campaigns', 'adsets', 'ads']) {
    const result = await GET(new Request(`http://127.0.0.1:3000/api/ads?kind=${kind}&insights=1&ids=401,301,401&period=custom&since=2026-11-09&until=2026-12-08`));
    assert.equal(result.status, 200);
    const report = await result.json();
    assert.equal(report.rows[0].id, '301');
    assert.equal(report.rows[0].cost, 400);
  }
});

test('pixel reads stay scoped to a registered account and preserve pagination', async t => {
  process.env.META_ACCESS_TOKEN = 'pixel-read-test';
  process.env.META_AD_ACCOUNT_ID = '201';
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push(url.pathname.split('/').slice(-2).join('/'));
    assert.equal(options.method, 'GET');
    assert.match(url.searchParams.get('fields'), /last_fired_time/);
    assert.equal(url.searchParams.get('after'), 'cursor');
    return Response.json({ data: [{ id: '301', name: '테스트 픽셀', last_fired_time: '2026-12-08', is_unavailable: false }],
      paging: { next: 'https://graph.facebook.com/example', cursors: { after: 'next-page' } } });
  });
  const path = 'http://localhost:3000/api/ads?kind=pixels&after=cursor';
  const result = await GET(new Request(`${path}&accountId=201`));
  assert.deepEqual(await result.json(), { items: [{ id: '301', name: '테스트 픽셀', lastFiredAt: '2026-12-08', unavailable: false }], after: 'next-page' });
  assert.equal((await GET(new Request(`${path}&accountId=999`))).status, 403);
  assert.deepEqual(calls, ['act_201/adspixels']);
});

test('portfolio mappings fall back when ownership is unavailable', async t => {
  process.env.META_ACCESS_TOKEN = 'portfolio-test';
  process.env.META_AD_ACCOUNT_ID = '701';
  process.env.META_ACCOUNT_PORTFOLIOS = '{"701":{"id":"801","name":"테스트 비즈니스"}}';
  t.mock.method(globalThis, 'fetch', async url => {
    const field = url.searchParams.get('fields');
    if (field.startsWith('business')) return Response.json({ error: { message: 'business_management required', code: 200 } }, { status: 403 });
    return Response.json({ name: '테스트', currency: 'KRW' });
  });
  try {
    const result = await GET(new Request('http://localhost:3000/api/ads?kind=account-settings'));
    const response = await result.json();
    assert.deepEqual(response.items[0].details.business, { id: '801', name: '테스트 비즈니스', source: 'configuration' });
  } finally { delete process.env.META_ACCOUNT_PORTFOLIOS; }
});
