const numbers = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 });
const currencies = new Map();

export function formatInsight(key, value, currency) {
  if (value == null) return '—';
  if ((key !== 'spend' && key !== 'cost') || !/^[A-Z]{3}$/.test(currency || '')) return numbers.format(value);
  if (!currencies.has(currency)) currencies.set(currency, new Intl.NumberFormat('ko-KR', { style: 'currency', currency }));
  return currencies.get(currency).format(value);
}

export function nextMetricSort(previous, key) {
  return { key, direction: previous?.key === key && previous.direction === 'desc' ? 'asc' : 'desc' };
}

export function sortByMetric(rows, sort, valueFor = (row, key) => row[key]) {
  if (!sort) return rows;
  const multiplier = sort.direction === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = valueFor(a, sort.key);
    const y = valueFor(b, sort.key);
    if (x == null) return y == null ? 0 : 1;
    if (y == null) return -1;
    return multiplier * (x - y);
  });
}
