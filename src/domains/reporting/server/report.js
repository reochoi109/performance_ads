import 'server-only';
import { RequestError } from '../../../shared/http/request-error.js';
import { isMetaId } from '../../advertising/model.js';
import { bookingReportRow, reportPeriods, validReportDate } from '../metrics.js';

export async function report(account, kind, item, params, options) {
  const entityLevel = { campaigns: 'campaign', adsets: 'adset', ads: 'ad' };
  const level = item ? params.get('level') || (kind === 'ads' ? 'ad' : 'adset') : entityLevel[kind];
  if (!level || (item && !['adset', 'ad'].includes(level))) throw new RequestError('성과 조회 단위를 확인하세요.');
  const preset = params.get('period') || 'last_7d';
  if (!Object.hasOwn(reportPeriods, preset)) throw new RequestError('조회 기간을 선택하세요.');
  const since = params.get('since'), until = params.get('until');
  if (preset === 'custom' && (!validReportDate(since) || !validReportDate(until) || since > until)) {
    throw new RequestError('시작일과 종료일을 확인하세요.');
  }
  const scope = item ? (kind === 'ads' ? item.adset_id : item.id) : account.edge;
  if (item && !isMetaId(scope)) throw new RequestError('리포트를 조회할 광고 세트를 찾을 수 없습니다.');
  const ids = item ? null : [...new Set((params.get('ids') || '').split(',').filter(Boolean))].sort();
  if (ids && (!ids.length || ids.length > 75 || !ids.every(isMetaId))) throw new RequestError('성과를 조회할 항목을 확인하세요.');
  const after = params.get('after');
  const result = await account.request(`${scope}/insights`, 'GET', {
    ...(preset === 'custom' ? { time_range: { since, until } } : { date_preset: preset }), level,
    fields: 'campaign_id,campaign_name,adset_id,adset_name,ad_id,ad_name,account_currency,date_start,date_stop,spend,conversions,actions,reach,impressions,frequency',
    ...(ids ? { filtering: [{ field: `${level}.id`, operator: 'IN', value: ids }] } : {}),
    limit: '100', ...(after ? { after } : {}),
  }, options);
  const data = Array.isArray(result.data) ? result.data : [];
  const first = data[0];
  return { rows: data.map(row => bookingReportRow(row, level)).filter(row => row.id),
    after: result.paging?.next ? result.paging.cursors?.after ?? null : null,
    dateStart: first?.date_start || since, dateEnd: first?.date_stop || until, currency: first?.account_currency };
}
