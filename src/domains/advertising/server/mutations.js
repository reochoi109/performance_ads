import 'server-only';
import { RequestError } from '../../../shared/http/request-error.js';
import { entityFor, owned } from './entities.js';
import { canChangeDelivery, isMetaId, validBulkBudget } from '../model.js';

function input(entity, values, creating) {
  if (!values || Array.isArray(values) || typeof values !== 'object') throw new RequestError('설정은 JSON 객체여야 합니다.');
  const allowed = new Set(['name', 'status', ...entity.edit, ...(creating ? entity.create : [])]);
  for (const key of Object.keys(values)) if (!allowed.has(key)) throw new RequestError(`이 작업에서 저장할 수 없는 필드입니다 · ${key}`);
  if ('name' in values && (typeof values.name !== 'string' || !values.name.trim())) throw new RequestError('이름을 입력하세요.');
  if ('status' in values && !['ACTIVE', 'PAUSED'].includes(values.status)) throw new RequestError('상태 값이 올바르지 않습니다.');
  for (const key of ['daily_budget', 'lifetime_budget', 'bid_amount', 'spend_cap']) {
    if (key in values && !/^\d+$/.test(String(values[key]))) throw new RequestError(`${key}에 0 이상의 정수를 입력하세요.`);
  }
  if ('creative' in values && (!isMetaId(values.creative?.creative_id) || Object.keys(values.creative).length !== 1)) {
    throw new RequestError('기존 광고 소재 ID를 입력하세요.');
  }
  if (creating && !values.name?.trim()) throw new RequestError('이름을 입력하세요.');
  if (creating && entity.marker === 'objective' && !values.objective) throw new RequestError('캠페인 목표를 선택하세요.');
  if (creating && entity.marker === 'campaign_id' && (!values.targeting?.geo_locations || !values.optimization_goal || !values.billing_event)) {
    throw new RequestError('위치 타기팅, 최적화 목표, 청구 기준을 입력하세요.');
  }
  if (creating && entity.marker === 'adset_id' && !values.creative) throw new RequestError('기존 광고 소재 ID를 입력하세요.');
  if (!creating && !Object.keys(values).length) throw new RequestError('변경된 내용이 없습니다.');
  return values;
}

export async function bulkChange(account, kind, ids, changes) {
  const entity = entityFor(kind);
  if (!['adsets', 'ads'].includes(kind)) throw new RequestError('광고 세트 또는 광고만 일괄 변경할 수 있습니다.');
  if (!Array.isArray(ids) || !ids.length || ids.length > 50 || !ids.every(isMetaId)) {
    throw new RequestError('일괄 변경할 항목을 확인하세요.');
  }
  const values = input(entity, changes, false);
  const keys = Object.keys(values);
  const field = keys[0];
  const budget = ['daily_budget', 'lifetime_budget'].includes(field);
  if (keys.length !== 1 || (field !== 'status' && !(kind === 'adsets' && budget))) {
    throw new RequestError('한 번에 게재 설정 또는 광고 세트 예산 한 가지를 변경할 수 있습니다.');
  }
  if (budget && !validBulkBudget(values[field])) {
    throw new RequestError('예산에 0보다 큰 정수를 입력하세요.');
  }
  const unique = [...new Set(ids)];
  const results = [];
  for (let index = 0; index < unique.length; index += 4) {
    const group = await Promise.all(unique.slice(index, index + 4).map(async id => {
      try {
        const item = await owned(account, kind, id, { fresh: true }, !budget);
        if (!canChangeDelivery(item.status)) throw new RequestError('보관 또는 삭제된 항목이거나 게재 설정을 변경할 수 없습니다.');
        if (budget && !(Number(item[field]) > 0)) {
          throw new RequestError('선택한 예산 유형을 사용하는 광고 세트가 아닙니다.');
        }
        if (String(item[field]) === String(values[field])) return { id, skipped: true, item: { [field]: item[field], ...(!budget ? { effective_status: item.effective_status } : {}) } };
        const result = await account.request(id, 'POST', values);
        if (result.success === false) throw new RequestError('Meta에서 변경을 완료하지 못했습니다.');
        if (budget) return { id, item: values };
        const actual = await owned(account, kind, id, { fresh: true }, true).catch(() => null);
        return { id, item: { status: actual?.status || values.status, effective_status: actual?.effective_status || null } };
      } catch (error) {
        return { id, error: error.status ? error.message : '변경 결과를 확인할 수 없습니다.' };
      }
    }));
    results.push(...group);
  }
  return { results };
}

export async function createAdvertising(account, kind, parent, values) {
  const entity = entityFor(kind);
  const payload = { ...input(entity, values, true), status: values.status || 'PAUSED' };
  if (entity.parent) {
    await owned(account, entity.parent, parent, { fresh: true });
    payload[entity.parentField] = parent;
  }
  if (kind === 'campaigns') {
    payload.special_ad_categories ??= [];
    if (!payload.daily_budget && !payload.lifetime_budget) payload.is_adset_budget_sharing_enabled ??= false;
  }
  return account.request(`${account.edge}/${kind}`, 'POST', payload);
}

export async function updateAdvertising(account, kind, id, values) {
  const entity = entityFor(kind);
  await owned(account, kind, id, { fresh: true });
  return account.request(id, 'POST', input(entity, values, false));
}

export async function deleteAdvertising(account, kind, id) {
  entityFor(kind);
  await owned(account, kind, id, { fresh: true });
  return account.request(id, 'DELETE');
}
