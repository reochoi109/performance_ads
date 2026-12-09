import { useId, useState } from 'react';
import { Accordion, AccordionDetails, AccordionSummary, Alert, Box, Button, FormControlLabel, MenuItem, Paper, Stack, Switch, TextField, Typography } from '@mui/material';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import dayjs from 'dayjs';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { entities, objectives, statusLabels } from '../model.js';
import { audienceFields, mergeAudience } from '../targeting.js';
import { conversionEvents } from '../../measurement/pixel-settings.js';
import KoreanDates from '../../../shared/ui/korean-dates.js';
import ActionDialog from '../../../shared/ui/action-dialog.js';
import SelectField from '../../../shared/ui/select-field.js';

const stringify = data => JSON.stringify(data, null, 2);
const defined = (item, keys) => Object.fromEntries(keys.filter(key => item?.[key] != null).map(key => [key, item[key]]));
const isBudget = key => ['daily_budget', 'lifetime_budget'].includes(key);
const numericField = { htmlInput: { inputMode: 'numeric', pattern: '[0-9]+' } };
const jsonField = { sx: { fontFamily: 'monospace' } };
const bids = { LOWEST_COST_WITHOUT_CAP: '최대 볼륨', COST_CAP: '결과당 비용 목표', LOWEST_COST_WITH_BID_CAP: '입찰가 한도', LOWEST_COST_WITH_MIN_ROAS: '최소 ROAS' };
const platforms = { facebook: 'Facebook', instagram: 'Instagram', messenger: 'Messenger', audience_network: 'Audience Network', threads: 'Threads' };
const optimizations = { OFFSITE_CONVERSIONS: '웹사이트 전환', LANDING_PAGE_VIEWS: '랜딩 페이지 조회', LINK_CLICKS: '링크 클릭',
  REACH: '도달', IMPRESSIONS: '노출', LEAD_GENERATION: '잠재 고객', CONVERSATIONS: '메시지 대화', THRUPLAY: '동영상 조회', VALUE: '전환 가치' };
const billingEvents = { IMPRESSIONS: '노출', LINK_CLICKS: '링크 클릭', POST_ENGAGEMENT: '게시물 참여', THRUPLAY: '동영상 조회' };
const destinations = { WEBSITE: '웹사이트', APP: '앱', MESSENGER: 'Messenger', INSTAGRAM_DIRECT: 'Instagram 메시지', WHATSAPP: 'WhatsApp', ON_AD: '광고 내 양식' };
const scheduleChanged = (value, original) => (value?.valueOf() ?? null) !== (original ? dayjs(original).valueOf() : null);
const adSetFields = ['start_time', 'end_time', 'billing_event', 'optimization_goal', 'bid_amount', 'destination_type'];

export default function Editor({ kind, item, onSave, onClose, saving, parentName, pixelDefaults }) {
  const titleId = useId();
  const entity = entities[kind];
  const advancedKeys = [...entity.edit, ...(item ? [] : entity.create)].filter(key => !isBudget(key) &&
    !['creative', 'objective', 'targeting', 'bid_strategy', ...adSetFields].includes(key));
  const [name, setName] = useState(item?.name || '');
  const [status, setStatus] = useState(item && !['PAUSED', 'ACTIVE'].includes(item.status) ? '' : item?.status || 'PAUSED');
  const [objective, setObjective] = useState('');
  const [daily, setDaily] = useState(item?.daily_budget ?? '');
  const [lifetime, setLifetime] = useState(item?.lifetime_budget ?? '');
  const [creative, setCreative] = useState(item?.creative?.id || '');
  const [billing, setBilling] = useState(item?.billing_event || 'IMPRESSIONS');
  const [optimization, setOptimization] = useState(item?.optimization_goal || '');
  const [targeting, setTargeting] = useState(item?.targeting ? stringify(item.targeting) : '{}');
  const [bid, setBid] = useState(item?.bid_strategy || '');
  const [bidAmount, setBidAmount] = useState(item?.bid_amount ?? '');
  const [start, setStart] = useState(item?.start_time ? dayjs(item.start_time) : null);
  const [end, setEnd] = useState(item?.end_time ? dayjs(item.end_time) : null);
  const [destination, setDestination] = useState('');
  const [pixel, setPixel] = useState(item?.promoted_object?.pixel_id || '');
  const [eventName, setEventName] = useState(item?.promoted_object?.custom_event_type || '');
  const initialAudience = audienceFields(item);
  const [audience, setAudience] = useState(initialAudience);
  const changeAudience = key => event => setAudience(previous => ({ ...previous, [key]: event.target.value }));
  const initialAdvanced = stringify(defined(item, advancedKeys));
  const [advanced, setAdvanced] = useState(initialAdvanced);
  const [error, setError] = useState('');
  const changed = !!item && (name !== (item.name || '') || (!!status && status !== item.status) ||
    String(daily) !== String(item.daily_budget ?? '') || String(lifetime) !== String(item.lifetime_budget ?? '') ||
    creative !== (item.creative?.id || '') || billing !== (item.billing_event || 'IMPRESSIONS') || optimization !== (item.optimization_goal || '') ||
    targeting !== (item.targeting ? stringify(item.targeting) : '{}') || bid !== (item.bid_strategy || '') ||
    String(bidAmount) !== String(item.bid_amount ?? '') || scheduleChanged(start, item.start_time) || scheduleChanged(end, item.end_time) ||
    pixel !== (item.promoted_object?.pixel_id || '') || eventName !== (item.promoted_object?.custom_event_type || '') ||
    stringify(audience) !== stringify(initialAudience) || advanced !== initialAdvanced);

  async function submit(event) {
    event.preventDefault();
    setError('');
    try {
      const values = {};
      const extras = JSON.parse(advanced);
      if (!extras || typeof extras !== 'object' || Array.isArray(extras)) throw new Error('추가 설정은 JSON 객체로 입력하세요.');
      const initial = JSON.parse(initialAdvanced);
      for (const [key, value] of Object.entries(extras)) {
        if (!advancedKeys.includes(key)) throw new Error(`추가 설정에서 사용할 수 없는 항목 · ${key}`);
        if (JSON.stringify(initial[key]) !== JSON.stringify(value)) values[key] = value;
      }
      if (name.trim() !== item?.name) values.name = name.trim();
      if (status && status !== item?.status) values.status = status;
      if ((!item || item.status !== 'ACTIVE') && status === 'ACTIVE' && !window.confirm('활성 상태로 저장할까요? 상위 항목과 일정에 따라 게재될 수 있습니다.')) return;
      if (kind !== 'ads') {
        if (daily !== '' && String(daily) !== String(item?.daily_budget ?? '')) values.daily_budget = daily;
        if (lifetime !== '' && String(lifetime) !== String(item?.lifetime_budget ?? '')) values.lifetime_budget = lifetime;
        if (bid && bid !== item?.bid_strategy) values.bid_strategy = bid;
      }
      if (kind === 'campaigns' && !item) values.objective = objective;
      if (kind === 'adsets') {
        const draft = JSON.parse(targeting);
        if (!draft || Array.isArray(draft) || typeof draft !== 'object') throw new Error('타기팅은 JSON 객체로 입력하세요.');
        const target = mergeAudience(draft, audience, initialAudience);
        if (JSON.stringify(target) !== JSON.stringify(item?.targeting || {})) values.targeting = target;
        if (optimization && optimization !== item?.optimization_goal) values.optimization_goal = optimization;
        if (billing && billing !== item?.billing_event) values.billing_event = billing;
        if (bidAmount !== '' && String(bidAmount) !== String(item?.bid_amount ?? '')) values.bid_amount = bidAmount;
        if (!item && destination) values.destination_type = destination;
        for (const [field, value] of [['start_time', start], ['end_time', end]]) {
          if (!scheduleChanged(value, item?.[field])) continue;
          if (!value?.isValid()) throw new Error('변경할 시작·종료 시각을 선택하세요.');
          values[field] = value.toISOString();
        }
        if (start && end && end.valueOf() <= start.valueOf()) throw new Error('종료 시각은 시작 시각 이후로 설정하세요.');
        const oldPromoted = item?.promoted_object || {};
        const promoted = { ...(values.promoted_object || oldPromoted) };
        if (pixel !== (oldPromoted.pixel_id || '') || eventName !== (oldPromoted.custom_event_type || '')) {
          if (pixel !== (oldPromoted.pixel_id || '')) { if (pixel) promoted.pixel_id = pixel; else delete promoted.pixel_id; }
          if (eventName !== (oldPromoted.custom_event_type || '')) { if (eventName) promoted.custom_event_type = eventName; else delete promoted.custom_event_type; }
          values.promoted_object = promoted;
        }
      }
      if (kind === 'ads' && creative.trim() && creative.trim() !== item?.creative?.id) values.creative = { creative_id: creative.trim() };
      if (item && !Object.keys(values).length) throw new Error('변경된 내용이 없습니다.');
      await onSave(values);
    } catch (failure) { setError(failure instanceof SyntaxError ? 'JSON 형식을 확인하세요.' : failure.message); }
  }

  const fields = <>
        {parentName && <Typography color="text.secondary" variant="body2" sx={{ mb: 2 }}>상위 항목 · {parentName}</Typography>}
        <Box component="fieldset" disabled={saving} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 2, border: 0, m: 0, px: 0, py: 1, minWidth: 0 }}>
        <TextField label="이름" autoFocus={!item} required value={name} onChange={e => setName(e.target.value)} />
        <Stack sx={{ minHeight: 56, justifyContent: 'center' }}>
          <Typography variant="caption" color="text.secondary">게재 설정</Typography>
          {status ? <FormControlLabel label={status === 'ACTIVE' ? '활성' : '일시 중지'}
            control={<Switch checked={status === 'ACTIVE'} disabled={saving} slotProps={{ input: { role: 'switch', 'aria-label': '게재 설정' } }}
              onChange={(_, enabled) => setStatus(enabled ? 'ACTIVE' : 'PAUSED')} />} /> :
            <Typography variant="body2">{statusLabels[item?.status] || item?.status || '변경할 수 없음'}</Typography>}
        </Stack>
        {!item && kind === 'campaigns' && <SelectField required label="캠페인 목표" choices={objectives}
          value={objective} onChange={e => setObjective(e.target.value)} />}
        {item && kind === 'campaigns' && <TextField label="캠페인 목표" value={objectives[item.objective] || item.objective || ''}
          slotProps={{ input: { readOnly: true } }} helperText="생성 시 선택한 목표" />}
        {kind !== 'ads' && <>
          <Typography variant="subtitle2" sx={{ gridColumn: '1 / -1', mt: 1, fontWeight: 750 }}>예산 및 입찰</Typography>
          <TextField label="일 예산" helperText="계정 통화 최소 단위" slotProps={numericField} value={daily} onChange={e => setDaily(e.target.value)} />
          <TextField label="총 예산" helperText="계정 통화 최소 단위" slotProps={numericField} value={lifetime} onChange={e => setLifetime(e.target.value)} />
          <SelectField label="입찰 전략" choices={bids} emptyLabel="Meta 기본값" preserveUnknown
            value={bid} onChange={e => setBid(e.target.value)} />
        </>}
        {kind === 'adsets' && <>
          <TextField label="입찰가" slotProps={numericField} value={bidAmount} onChange={e => setBidAmount(e.target.value)} />
          <Typography variant="subtitle2" sx={{ gridColumn: '1 / -1', mt: 1, fontWeight: 750 }}>전환 및 일정</Typography>
          <SelectField label="최적화 목표" choices={optimizations} preserveUnknown required={!item}
            value={optimization} onChange={e => setOptimization(e.target.value)} />
          <SelectField label="청구 기준" choices={billingEvents} preserveUnknown required={!item}
            value={billing} onChange={e => setBilling(e.target.value)} />
          {!item && <SelectField label="전환 위치" choices={destinations} emptyLabel="선택 안 함"
            value={destination} onChange={e => setDestination(e.target.value)} />}
          {!item && pixelDefaults && <Button variant="outlined" sx={{ justifySelf: 'start', gridColumn: '1 / -1' }}
            onClick={() => { setPixel(pixelDefaults.pixelId); setEventName(pixelDefaults.eventName); }}>기본 픽셀 및 이벤트 적용</Button>}
          <TextField label="픽셀 ID" slotProps={numericField} value={pixel} onChange={e => setPixel(e.target.value)} />
          <SelectField label="전환 이벤트" choices={conversionEvents} emptyLabel="선택 안 함" preserveUnknown
            value={eventName} onChange={e => setEventName(e.target.value)} />
          <KoreanDates>
            <DateTimePicker label="시작 시각" value={start} onChange={setStart} ampm={false} disabled={saving}
              slotProps={{ textField: { helperText: '이 브라우저 시간대' } }} />
            <DateTimePicker label="종료 시각" value={end} onChange={setEnd} ampm={false} disabled={saving}
              slotProps={{ textField: { helperText: '이 브라우저 시간대' } }} />
          </KoreanDates>
          <Typography variant="subtitle2" sx={{ gridColumn: '1 / -1', mt: 1, fontWeight: 750 }}>타겟 및 노출 위치</Typography>
          <TextField label="포함 국가" placeholder="KR" helperText="국가 코드를 쉼표로 구분" value={audience.countries} onChange={changeAudience('countries')} />
          <TextField select label="노출 플랫폼" value={audience.publisher_platforms} onChange={changeAudience('publisher_platforms')}
            slotProps={{ select: { multiple: true }, inputLabel: { shrink: true } }} helperText="비우면 플랫폼 제한 없음">
            {[...new Set([...Object.keys(platforms), ...audience.publisher_platforms])].map(key => <MenuItem key={key} value={key}>{platforms[key] || key}</MenuItem>)}
          </TextField>
          <TextField label="최소 연령" slotProps={numericField} value={audience.age_min} onChange={changeAudience('age_min')} />
          <TextField label="최대 연령" slotProps={numericField} value={audience.age_max} onChange={changeAudience('age_max')} />
          <TextField label="핀 위도" value={audience.latitude} onChange={changeAudience('latitude')} />
          <TextField label="핀 경도" value={audience.longitude} onChange={changeAudience('longitude')} />
          <TextField label="핀 반경" value={audience.radius} onChange={changeAudience('radius')} />
          <TextField select label="거리 단위" value={audience.distance_unit} onChange={changeAudience('distance_unit')}>
            <MenuItem value="kilometer">km</MenuItem><MenuItem value="mile">mi</MenuItem>
          </TextField>
          <Accordion disableGutters elevation={0} variant="outlined" sx={{ gridColumn: '1 / -1' }}>
            <AccordionSummary expandIcon={<ExpandMoreRounded />}>타기팅 상세 (JSON)</AccordionSummary>
            <AccordionDetails><TextField fullWidth label="타기팅 JSON" multiline minRows={5} value={targeting} onChange={e => setTargeting(e.target.value)}
              helperText="도시·제외 위치·맞춤 타겟·세부 게재 위치를 편집할 수 있습니다. 위 입력란에서 바꾼 값이 같은 항목에 우선 적용됩니다." slotProps={{ input: jsonField }} /></AccordionDetails>
          </Accordion>
        </>}
        {kind === 'ads' && <TextField label="기존 광고 소재 ID" required={!item} slotProps={numericField} value={creative} onChange={e => setCreative(e.target.value)} />}
        {!!advancedKeys.length && <Accordion disableGutters elevation={0} variant="outlined" sx={{ gridColumn: '1 / -1' }}>
          <AccordionSummary expandIcon={<ExpandMoreRounded />}>추가 설정 (JSON)</AccordionSummary>
          <AccordionDetails><TextField fullWidth multiline minRows={4} label="추가 설정 JSON" value={advanced} onChange={e => setAdvanced(e.target.value)}
            helperText={advancedKeys.join(', ')} slotProps={{ input: jsonField }} /></AccordionDetails>
        </Accordion>}
        </Box>
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
  </>;

  if (item) return <Paper component="form" variant="outlined" aria-labelledby={titleId} onSubmit={submit} sx={{ p: { xs: 2, sm: 3 } }}>
    <Stack direction="row" spacing={1.5} useFlexGap sx={{ position: 'sticky', top: { xs: 60, sm: 68 }, zIndex: 1, bgcolor: 'background.paper',
      py: 1.5, mb: 2, borderBottom: '1px solid', borderColor: 'divider', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
      <Typography id={titleId} component="h2" variant="h2">{entity.title} 설정</Typography>
      <Stack direction="row" spacing={1}>
        <Button onClick={onClose} disabled={saving || !changed}>변경 취소</Button>
        <Button type="submit" variant="contained" disabled={saving || !changed}>{saving ? '저장 중…' : '변경사항 저장'}</Button>
      </Stack>
    </Stack>
    {fields}
  </Paper>;

  return <ActionDialog title={`${entity.title} 생성`} busy={saving}
    onClose={onClose} onConfirm={submit} confirmLabel={saving ? '저장 중…' : '저장'}>{fields}</ActionDialog>;
}
