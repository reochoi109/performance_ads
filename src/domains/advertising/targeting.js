export function audienceFields(item) {
  const targeting = item?.targeting || {};
  const pin = targeting.geo_locations?.custom_locations?.length === 1 ? targeting.geo_locations.custom_locations[0] : {};
  return { countries: (targeting.geo_locations?.countries || []).join(', '), age_min: String(targeting.age_min ?? ''),
    age_max: String(targeting.age_max ?? ''), publisher_platforms: targeting.publisher_platforms || [],
    latitude: String(pin.latitude ?? ''), longitude: String(pin.longitude ?? ''), radius: String(pin.radius ?? ''),
    distance_unit: pin.distance_unit || 'kilometer' };
}

export function mergeAudience(current, draft, initial) {
  const target = { ...current };
  const geo = { ...target.geo_locations };
  if (draft.countries !== initial.countries) {
    const codes = draft.countries.toUpperCase().split(/[,\s]+/).filter(Boolean);
    if (codes.some(code => !/^[A-Z]{2}$/.test(code))) throw new Error('국가는 KR처럼 두 글자 국가 코드로 입력하세요.');
    if (codes.length) geo.countries = [...new Set(codes)]; else delete geo.countries;
  }
  const pinKeys = ['latitude', 'longitude', 'radius', 'distance_unit'];
  if (pinKeys.some(key => draft[key] !== initial[key])) {
    const { latitude, longitude, radius, distance_unit } = draft;
    if (geo.custom_locations?.length > 1) throw new Error('핀을 여러 개 둔 광고 세트는 타기팅 JSON에서 편집하세요.');
    if (!latitude && !longitude && !radius) delete geo.custom_locations;
    else {
      if (![latitude, longitude, radius].every(value => value.trim() && Number.isFinite(Number(value))) ||
          Math.abs(Number(latitude)) > 90 || Math.abs(Number(longitude)) > 180 || !(Number(radius) > 0)) {
        throw new Error('핀의 위도·경도와 0보다 큰 반경을 입력하세요.');
      }
      geo.custom_locations = [{ latitude: Number(latitude), longitude: Number(longitude), radius: Number(radius), distance_unit }];
    }
  }
  if (Object.keys(geo).length || Object.hasOwn(target, 'geo_locations')) target.geo_locations = geo;
  for (const key of ['age_min', 'age_max']) if (draft[key] !== initial[key]) {
    if (!draft[key]) delete target[key];
    else if (!/^\d+$/.test(draft[key])) throw new Error('연령은 숫자로 입력하세요.');
    else target[key] = Number(draft[key]);
  }
  if (target.age_min > target.age_max) throw new Error('최소 연령은 최대 연령보다 클 수 없습니다.');
  if (JSON.stringify(draft.publisher_platforms) !== JSON.stringify(initial.publisher_platforms)) {
    if (draft.publisher_platforms.length) target.publisher_platforms = draft.publisher_platforms;
    else delete target.publisher_platforms;
    for (const [platform, key] of Object.entries({ facebook: 'facebook_positions', instagram: 'instagram_positions',
      messenger: 'messenger_positions', audience_network: 'audience_network_positions', threads: 'threads_positions' })) {
      if (!draft.publisher_platforms.includes(platform)) delete target[key];
    }
  }
  return target;
}
