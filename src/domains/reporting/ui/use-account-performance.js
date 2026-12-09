'use client';

import { useEffect, useRef, useState } from 'react';

export default function useAccountPerformance({ load, accountId, kind, items, range, refresh }) {
  const idsKey = items.map(item => item.id).join(',');
  const { period, since, until } = range;
  const key = JSON.stringify([accountId, kind, idsKey, period, since, until, refresh]);
  const previousRefresh = useRef(refresh);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!accountId || !idsKey) return;
    let active = true;
    const fresh = refresh !== previousRefresh.current;
    previousRefresh.current = refresh;
    async function fetchReport() {
      const ids = idsKey.split(',');
      const batches = [];
      for (let index = 0; index < ids.length && active; index += 30) {
        batches.push(await load({ accountId, kind, insights: '1', ids: ids.slice(index, index + 30).join(','), period,
          ...(since ? { since, until } : {}), ...(fresh ? { fresh: '1' } : {}) }));
      }
      if (!active) return;
      const withDates = batches.find(batch => batch.dateStart);
      setResult({ key, rows: Object.fromEntries(batches.flatMap(batch => batch.rows.map(row => [row.id, row]))),
        currency: withDates?.currency, dateStart: withDates?.dateStart, dateEnd: withDates?.dateEnd });
    }
    fetchReport().catch(error => { if (active) setResult({ key, error: error.message }); });
    return () => { active = false; };
  }, [load, accountId, kind, idsKey, period, since, until, refresh, key]);

  return result?.key === key ? result : { loading: !!accountId && !!idsKey };
}
