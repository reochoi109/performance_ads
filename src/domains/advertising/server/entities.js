import 'server-only';
import { entities, isMetaId } from '../model.js';
import { RequestError } from '../../../shared/http/request-error.js';

export const fields = entity => `id,name,account_id,status,effective_status,${entity.fields}`;

export function entityFor(kind) {
  if (!Object.hasOwn(entities, kind)) throw new RequestError('지원하는 항목은 캠페인, 광고 세트, 광고입니다.');
  return entities[kind];
}

export async function owned(account, kind, id, options, statusOnly = false) {
  if (!isMetaId(id)) throw new RequestError('항목 ID 형식이 잘못되었습니다.');
  const entity = entityFor(kind);
  const requested = statusOnly ? `id,account_id,status,effective_status,${entity.marker}` : fields(entity);
  const value = await account.request(id, 'GET', { fields: requested }, options);
  if (String(value.account_id) !== account.id || value[entity.marker] == null) {
    throw new RequestError('선택한 계정의 항목을 찾을 수 없습니다.', 404);
  }
  return value;
}
