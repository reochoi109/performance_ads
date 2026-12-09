export const child = { campaigns: 'adsets', adsets: 'ads' };

export const isMetaId = id => typeof id === 'string' && /^\d{1,30}$/.test(id);
export const canChangeDelivery = status => status === 'ACTIVE' || status === 'PAUSED';
export const validBulkBudget = amount => typeof amount === 'string' && /^[1-9]\d{0,18}$/.test(amount) && BigInt(amount) <= 9223372036854775807n;

export const entities = {
  campaigns: {
    title: '캠페인', marker: 'objective', fields: 'objective,buying_type,special_ad_categories,daily_budget,lifetime_budget,bid_strategy,spend_cap,special_ad_category_country,is_adset_budget_sharing_enabled',
    create: ['objective', 'buying_type'],
    edit: ['daily_budget', 'lifetime_budget', 'bid_strategy', 'spend_cap', 'special_ad_categories', 'special_ad_category_country', 'is_adset_budget_sharing_enabled'],
  },
  adsets: {
    title: '광고 세트', marker: 'campaign_id', parent: 'campaigns', parentField: 'campaign_id',
    fields: 'campaign_id,daily_budget,lifetime_budget,billing_event,optimization_goal,bid_strategy,bid_amount,targeting,promoted_object,destination_type,start_time,end_time,attribution_spec',
    create: ['destination_type'],
    edit: ['daily_budget', 'lifetime_budget', 'bid_strategy', 'bid_amount', 'targeting', 'start_time', 'end_time', 'billing_event', 'optimization_goal', 'promoted_object', 'attribution_spec'],
  },
  ads: {
    title: '광고', marker: 'adset_id', parent: 'adsets', parentField: 'adset_id', fields: 'adset_id,campaign_id,creative{id,name,thumbnail_url,image_url},tracking_specs',
    create: [], edit: ['creative', 'tracking_specs'],
  },
};

export const statusLabels = { ACTIVE: '활성', PAUSED: '일시 중지', ARCHIVED: '보관됨', DELETED: '삭제됨',
  CAMPAIGN_PAUSED: '캠페인 일시 중지', ADSET_PAUSED: '광고 세트 일시 중지', PENDING_REVIEW: '검토 중', DISAPPROVED: '반려' };

export const objectives = {
  OUTCOME_AWARENESS: '인지도', OUTCOME_TRAFFIC: '트래픽', OUTCOME_ENGAGEMENT: '참여',
  OUTCOME_LEADS: '잠재 고객', OUTCOME_APP_PROMOTION: '앱 홍보', OUTCOME_SALES: '판매',
};

export const detailSections = {
  campaigns: { schedule: '일정 및 게재 상태', budget: '예산 및 캠페인 설정' },
  adsets: { schedule: '일정 및 게재 상태', budget: '입찰·기여·예산', targeting: '타기팅 및 최적화' },
  ads: { review: '게재 및 검토 상태', creative: '추적 및 소재 설정' },
};
