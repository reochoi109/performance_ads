import 'server-only';
import { isMetaId } from '../../advertising/model.js';
import { RequestError } from '../../../shared/http/request-error.js';

export async function readPixels(account, params, options) {
  const after = params.get('after');
  if (after && after.length > 2000) throw new RequestError('픽셀 페이지를 다시 조회하세요.');
  const data = await account.request(`${account.edge}/adspixels`, 'GET', {
    fields: 'id,name,last_fired_time,is_unavailable,owner_business{id,name}', limit: '50', ...(after ? { after } : {}),
  }, options);
  return {
    items: (data.data || []).filter(pixel => isMetaId(pixel.id)).map(pixel => ({
      id: pixel.id, name: pixel.name, lastFiredAt: pixel.last_fired_time,
      unavailable: pixel.is_unavailable, business: pixel.owner_business,
    })),
    after: data.paging?.next ? data.paging.cursors?.after || null : null,
  };
}
