import 'server-only';
import { RequestError } from '../../../shared/http/request-error.js';
import { cleanAd, loadMedia } from '../../creatives/server/media.js';
import { report } from '../../reporting/server/report.js';
import { entityFor, fields, owned } from './entities.js';

const detailGroups = {
  campaigns: {
    schedule: 'created_time,updated_time,start_time,stop_time,configured_status,effective_status',
    budget: 'budget_remaining,spend_cap,bid_strategy,special_ad_category_country,is_adset_budget_sharing_enabled,adlabels',
  },
  adsets: {
    schedule: 'created_time,updated_time,start_time,end_time,configured_status,effective_status,review_feedback',
    budget: 'attribution_spec,bid_constraints,bid_strategy,pacing_type,adset_schedule,budget_remaining,daily_min_spend_target,daily_spend_cap,lifetime_min_spend_target,lifetime_spend_cap',
    targeting: 'targeting,targeting_optimization_types,promoted_object,optimization_goal,optimization_sub_event,billing_event,regional_regulated_categories,regional_regulation_identities',
  },
  ads: {
    review: 'created_time,updated_time,configured_status,effective_status,ad_review_feedback,issues_info',
    creative: 'tracking_specs,conversion_specs,adlabels,creative{id,name,body,title,object_type,object_story_spec,asset_feed_spec,url_tags,image_hash,image_url,thumbnail_url}',
  },
};

export async function readAdvertising(account, kind, params, options) {
  const id = params.get('id');
  const insights = params.get('insights') === '1';
  if (id) {
    if (params.get('statusOnly') === '1') return { item: await owned(account, kind, id, options, true) };
    const item = await owned(account, kind, id, options);
    if (insights) return report(account, kind, item, params, options);
    const section = params.get('section');
    if (section) {
      if (!Object.hasOwn(detailGroups[kind], section)) throw new RequestError('이 항목에 없는 상세 섹션입니다.');
      return { data: await account.request(id, 'GET', { fields: detailGroups[kind][section] }, options) };
    }
    if (kind !== 'ads') return { item };
    const media = await loadMedia(account, item, options);
    return { item: { ...cleanAd(item), media } };
  }
  const entity = entityFor(kind);
  if (insights) return report(account, kind, null, params, options);
  const parent = params.get('parent');
  const after = params.get('after');
  if (parent && !entity.parent) throw new RequestError('캠페인 목록은 상위 항목 없이 조회합니다.');
  if (parent) await owned(account, entity.parent, parent, options);
  const result = await account.request(`${parent || account.edge}/${kind}`, 'GET', {
    fields: fields(entity), limit: '30', ...(after ? { after } : {}),
  }, options);
  return { account: account.id, items: kind === 'ads' ? result.data.map(cleanAd) : result.data,
    after: result.paging?.next ? result.paging.cursors?.after : null };
}
