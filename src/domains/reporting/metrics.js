export const reportPeriods = {
  today: '오늘', yesterday: '어제', last_7d: '최근 7일', last_14d: '최근 14일',
  last_30d: '최근 30일', this_month: '이번 달', last_month: '지난달', custom: '직접 선택',
};
export const insightMetricLabels = {
  spend: '지출 금액', bookings: '웹사이트 예약', cost: '예약당 비용', reach: '도달', impressions: '노출', frequency: '빈도',
};

export function validReportDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

const number = value => value != null && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null;

export function bookingReportRow(row, level) {
  // Meta v27 reports website Schedule in conversions. Older responses can expose the pixel action in actions.
  // Do not add schedule_total: it overlaps website results and can include other destinations.
  const key = 'schedule_website';
  const pixel = 'offsite_conversion.fb_pixel_schedule';
  const pick = (items, type) => items?.find(item => item.action_type === type)?.value;
  const conversions = number(pick(row.conversions, key)) ?? number(pick(row.actions, key)) ??
    number(pick(row.conversions, pixel)) ?? number(pick(row.actions, pixel)) ?? 0;
  const spend = number(row.spend);
  return {
    id: row[`${level}_id`], name: row[`${level}_name`] || row[`${level}_id`],
    adsetName: row.adset_name, spend, bookings: conversions,
    cost: conversions > 0 && spend != null ? spend / conversions : null,
    reach: number(row.reach), impressions: number(row.impressions), frequency: number(row.frequency),
  };
}
