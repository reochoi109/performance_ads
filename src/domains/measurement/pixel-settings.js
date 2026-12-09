import { isMetaId } from '../advertising/model.js';

export const conversionEvents = {
  SCHEDULE: '예약', LEAD: '잠재 고객', PURCHASE: '구매', COMPLETE_REGISTRATION: '등록 완료',
  CONTENT_VIEW: '콘텐츠 조회', ADD_TO_CART: '장바구니 추가', INITIATED_CHECKOUT: '결제 시작', CONTACT: '문의',
};

function normalize(value) {
  if (!isMetaId(value?.pixelId) || !Object.hasOwn(conversionEvents, value?.eventName)) return null;
  return { pixelId: value.pixelId, eventName: value.eventName };
}

export function readPixelSettings(accountId) {
  try { return normalize(JSON.parse(localStorage.getItem(`meta-pixel:${accountId}`))); }
  catch { return null; }
}

export function savePixelSettings(accountId, value) {
  if (!isMetaId(accountId)) throw new Error('광고 계정을 선택하세요.');
  const key = `meta-pixel:${accountId}`;
  if (!value) { localStorage.removeItem(key); return; }
  const settings = normalize(value);
  if (!settings) throw new Error('픽셀과 전환 이벤트를 선택하세요.');
  localStorage.setItem(key, JSON.stringify(settings));
}
