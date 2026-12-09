import { useState } from 'react';
import { Alert, LinearProgress, Paper, Stack, TextField, Typography } from '@mui/material';
import ActionDialog from '../../../shared/ui/action-dialog.js';
import FieldList from '../../../shared/ui/field-list.js';

const identityLabels = { id: 'ID', name: '이름' };

export default function AccountSettings({ accounts, aliases, onSave, onClose, data, error }) {
  const [draft, setDraft] = useState(aliases);
  return <ActionDialog title="광고 계정 관리" cancelLabel="닫기" confirmLabel="별칭 저장"
    onClose={onClose} onConfirm={() => onSave(draft)}>
      <Stack spacing={2}>
        {error && <Alert severity="error">{error}</Alert>}
        {!data && !error && <LinearProgress aria-label="계정 정보 불러오는 중" />}
        {data?.identity && <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="subtitle2">연결된 Meta 사용자</Typography>
          <FieldList data={data.identity} labels={identityLabels} />
        </Paper>}
        {accounts.map(entry => {
          const settings = data?.items.find(item => item.id === entry.id);
          const detail = settings?.details;
          return <Paper variant="outlined" key={entry.id} sx={{ p: 2 }}>
            <Stack spacing={1}>
              <Typography variant="subtitle2">{detail?.name || entry.name || entry.alias || entry.id}</Typography>
              <Typography variant="body2" color="text.secondary">광고 계정 ID · {entry.id}</Typography>
              <Typography variant="body2" color="text.secondary">비즈니스 포트폴리오 · {detail?.business ? `${detail.business.name || '이름 미제공'} (${detail.business.id})` : settings?.portfolioError || (data ? 'Meta 응답에서 확인되지 않음' : '확인 중')}</Typography>
              {detail?.currency && <Typography variant="caption" color="text.secondary">{detail.currency} · {detail.timezone_name}</Typography>}
              <TextField label="이 브라우저의 별칭" size="small" value={draft[entry.id] || ''} placeholder={entry.alias || detail?.name || entry.id}
                onChange={event => setDraft(previous => ({ ...previous, [entry.id]: event.target.value }))} slotProps={{ htmlInput: { maxLength: 60 } }} />
            </Stack>
          </Paper>;
        })}
        <Typography variant="caption" color="text.secondary">추가 광고 계정은 서버 설정의 META_AD_ACCOUNTS에 등록합니다.</Typography>
      </Stack>
  </ActionDialog>;
}
