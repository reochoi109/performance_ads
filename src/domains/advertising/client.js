export default async function requestAds(query, method = 'GET', body) {
  const response = await fetch(`/api/ads?${new URLSearchParams(query)}`, {
    method, cache: 'no-store', ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || '요청을 처리하지 못했습니다.');
  return data;
}

export async function readHierarchy({ accountId, kind, id }) {
  const { item } = await requestAds({ accountId, kind, id });
  const [campaign, adset] = await Promise.all([
    requestAds({ accountId, kind: 'campaigns', id: item.campaign_id }),
    kind === 'ads' ? requestAds({ accountId, kind: 'adsets', id: item.adset_id }) : null,
  ]);
  return { item, campaign: campaign.item, adset: adset?.item };
}

export async function applyBulkEdit({ accountId, kind, ids, values }) {
  const outcomes = [];
  for (let index = 0; index < ids.length; index += 50) {
    const portion = ids.slice(index, index + 50);
    try {
      const { results } = await requestAds({}, 'PATCH', { kind, accountId, ids: portion, values });
      outcomes.push(...results);
    } catch (failure) {
      outcomes.push(...portion.map(id => ({ id, error: failure.message })));
      outcomes.push(...ids.slice(index + portion.length).map(id => ({ id, error: '앞선 요청에 실패해 아직 적용하지 않았습니다.' })));
      break;
    }
  }
  return outcomes;
}
