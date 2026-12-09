import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advertisingCsv, filterAdvertisingRows } from '../src/domains/advertising/list-view.js';

const rows = [
  { id: '1234567890123456', name: '=SUM(1,2)', status: 'ACTIVE', effective_status: 'CAMPAIGN_PAUSED' },
  { id: '4321', name: 'Local Seoul', status: 'ACTIVE', effective_status: 'ACTIVE' },
];

test('list search combines name or ID with effective delivery status', () => {
  assert.deepEqual(filterAdvertisingRows(rows, ' SEOUL ', 'ACTIVE'), [rows[1]]);
  assert.deepEqual(filterAdvertisingRows(rows, '1234', 'CAMPAIGN_PAUSED'), [rows[0]]);
  assert.deepEqual(filterAdvertisingRows(rows, '1234', 'ACTIVE'), []);
});

test('CSV preserves selected columns and data while escaping formulas', () => {
  const csv = advertisingCsv(rows, { metrics: { 4321: { spend: 0 } }, columns: ['spend'], currency: 'KRW', range: { period: 'last_30d' } });
  assert.match(csv, /"지출 금액"\r\n/);
  assert.match(csv, /"1234567890123456","'=SUM\(1,2\)"/);
  assert.match(csv, /,0$/);
  assert.doesNotMatch(csv, /"웹사이트 예약"/);
});
