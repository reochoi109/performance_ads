'use client';

import { useCallback, useState } from 'react';
import { Accordion, AccordionDetails, AccordionSummary, LinearProgress } from '@mui/material';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import { objectives, statusLabels } from '../model.js';
import FieldList from '../../../shared/ui/field-list.js';
import RetryAlert from '../../../shared/ui/retry-alert.js';

const fieldValueLabels = { ...statusLabels, ...objectives };

const labels = {
  id: 'ID', name: '이름', status: '설정 상태', effective_status: '게재 상태', objective: '캠페인 목표', buying_type: '구매 유형',
  daily_budget: '일 예산 (최소 단위)', lifetime_budget: '총 예산 (최소 단위)', spend_cap: '지출 한도', budget_remaining: '남은 예산',
  start_time: '시작', end_time: '종료', stop_time: '종료', created_time: '생성 시각', updated_time: '수정 시각',
  bid_amount: '입찰가', bid_strategy: '입찰 전략', billing_event: '청구 기준', optimization_goal: '최적화 목표',
  attribution_spec: '기여 설정', promoted_object: '전환 대상', destination_type: '전환 위치', pixel_id: '픽셀 ID', custom_event_type: '전환 이벤트',
  age_min: '최소 연령', age_max: '최대 연령', geo_locations: '포함 위치', excluded_geo_locations: '제외 위치', countries: '국가',
  cities: '도시', regions: '지역', custom_locations: '위치 핀', latitude: '위도', longitude: '경도', radius: '반경', distance_unit: '거리 단위',
  publisher_platforms: '노출 플랫폼', facebook_positions: 'Facebook 게재 위치', instagram_positions: 'Instagram 게재 위치', device_platforms: '디바이스',
  tracking_specs: '추적 설정', conversion_specs: '전환 설정', creative: '광고 소재', image_hash: '이미지 해시', page_id: '페이지 ID',
  campaign_id: '캠페인 ID', adset_id: '광고 세트 ID', account_id: '광고 계정 ID',
  spend: '지출', impressions: '노출', reach: '도달', clicks: '클릭', ctr: 'CTR', cpc: 'CPC', cpm: 'CPM', actions: '행동 유형',
};

export function Fields({ data, omit }) {
  return <FieldList data={data} omit={omit} labels={labels} valueLabels={fieldValueLabels} />;
}

function useDetailData(load) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const open = useCallback(async () => {
    setLoading(true); setError('');
    try { setData(await load()); }
    catch (failure) { setError(failure.message); }
    finally { setLoading(false); }
  }, [load]);
  return { data, loading, error, open };
}

export function DetailSection({ label, load }) {
  const { data, loading, error, open } = useDetailData(load);
  return <Accordion disableGutters elevation={0} variant="outlined" onChange={(_, expanded) => {
    if (expanded && !data && !loading) open();
  }}>
    <AccordionSummary expandIcon={<ExpandMoreRounded />}>{label}</AccordionSummary>
    <AccordionDetails>
      {loading && <LinearProgress aria-label={`${label} 불러오는 중`} />}
      {error && <RetryAlert error={error} onRetry={open} />}
      {data && <Fields data={data.data} omit={['id', 'image_url', 'thumbnail_url']} />}
    </AccordionDetails>
  </Accordion>;
}
