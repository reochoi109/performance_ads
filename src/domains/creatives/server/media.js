import 'server-only';

export function safeImageUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port &&
        /(^|\.)(fbcdn\.net|fbsbx\.com|cdninstagram\.com)$/.test(url.hostname) && !url.searchParams.has('access_token')) {
      return url.href;
    }
  } catch { /* Missing or invalid media URL. */ }
  return null;
}

export function cleanAd(item) {
  if (!item.creative) return item;
  const { image_url, thumbnail_url, ...creative } = item.creative;
  return { ...item, creative: { ...creative, image_url: safeImageUrl(image_url), thumbnail_url: safeImageUrl(thumbnail_url) } };
}

export async function loadMedia(account, item, options) {
  const id = item.creative?.id;
  if (!id || !/^\d{1,30}$/.test(id)) return { assets: [] };
  try {
    const creative = await account.request(id, 'GET', {
      fields: 'image_url,image_hash,thumbnail_url,object_story_spec,asset_feed_spec', thumbnail_width: 800, thumbnail_height: 800,
    }, options);
    const spec = creative.object_story_spec || {};
    const link = spec.link_data || {};
    const candidates = [
      { image_hash: creative.image_hash || link.image_hash || spec.photo_data?.image_hash || spec.video_data?.image_hash,
        url: creative.image_url || link.picture || spec.video_data?.image_url },
      ...(link.child_attachments || []).map(entry => ({ ...entry, url: entry.picture })),
      ...(creative.asset_feed_spec?.images || []),
    ];
    const hashes = [...new Set(candidates.map(entry => entry.image_hash || entry.hash).filter(hash => /^[a-f\d]{32}$/i.test(hash || '')))];
    let library = [], warning;
    if (hashes.length) {
      try {
        const result = await account.request(`${account.edge}/adimages`, 'GET', {
          fields: 'hash,name,url,original_width,original_height,width,height', hashes, limit: '100',
        }, options);
        library = result.data || [];
      } catch { warning = '이미지 라이브러리에 접근하지 못해 소재에서 확인 가능한 정보만 표시합니다.'; }
    }
    const byHash = new Map(library.map(image => [image.hash, image]));
    const assets = new Map();
    for (const item of candidates) {
      const hash = item.image_hash || item.hash;
      const stored = byHash.get(hash);
      const url = safeImageUrl(stored?.url) || safeImageUrl(item.url);
      if (hash || url) assets.set(hash || url, { hash, url, name: stored?.name,
        width: stored?.original_width || stored?.width, height: stored?.original_height || stored?.height });
    }
    return { assets: [...assets.values()], thumbnail: safeImageUrl(creative.thumbnail_url), warning };
  } catch {
    return { assets: [], warning: '소재의 추가 이미지 정보를 가져오지 못했습니다.' };
  }
}
