import { insightMetricLabels } from '../reporting/metrics.js';
import { statusLabels } from './model.js';

export function filterAdvertisingRows(rows, query, delivery) {
  const search = query.trim().toLocaleLowerCase();
  return rows.filter(row =>
    (!delivery || row.effective_status === delivery) &&
    (!search || row.name?.toLocaleLowerCase().includes(search) || row.id.includes(search)));
}

function csvCell(value) {
  if (value == null) return '';
  if (typeof value === 'number') return String(value);
  const string = String(value);
  const safe = /^[\s\uFEFF\u0000]*[=+@-]|^[\r\n\t]/u.test(string) ? "'" + string : string;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function advertisingCsv(rows, { metrics, columns, currency, range }) {
  const header = ['ID', '이름', '설정 상태', '게재 상태', '통화', '조회 기간', '시작일', '종료일', ...columns.map(key => insightMetricLabels[key])];
  const values = rows.map(row => [row.id, row.name, statusLabels[row.status] || row.status,
    statusLabels[row.effective_status] || row.effective_status, currency, range.period, range.since, range.until,
    ...columns.map(key => metrics?.[row.id]?.[key])]);
  return [header, ...values].map(row => row.map(csvCell).join(',')).join('\r\n');
}

export function downloadAdvertisingCsv(csv, kind) {
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `meta-${kind}-report.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
