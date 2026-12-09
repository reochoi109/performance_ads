'use client';

import { useState } from 'react';
import { Alert, Stack, TextField, Typography } from '@mui/material';
import ActionDialog from '../../../shared/ui/action-dialog.js';
import SelectField from '../../../shared/ui/select-field.js';
import { validBulkBudget } from '../model.js';

const budgetLabels = { daily_budget: '일 예산', lifetime_budget: '총 예산' };
const verbs = { ACTIVE: '활성화', PAUSED: '일시 중지', budget: '예산 변경' };

export default function BulkEdit({ rows, kind, action, saving, onClose, onApply }) {
  const [budgetType, setBudgetType] = useState(rows.some(row => Number(row.daily_budget) > 0) ? 'daily_budget' : 'lifetime_budget');
  const [amount, setAmount] = useState('');
  const budget = action === 'budget';
  const targets = budget ? rows.filter(row => Number(row[budgetType]) > 0) : rows;
  const matched = targets.length;
  const validAmount = validBulkBudget(amount);
  return <ActionDialog title={`${kind} ${verbs[action]}`} maxWidth="xs" busy={saving}
    disabled={!matched || (budget && !validAmount)} onClose={onClose}
    confirmLabel={saving ? '적용 중…' : `${matched}개 ${verbs[action]}`}
    onConfirm={() => onApply(targets, budget ? { [budgetType]: amount } : { status: action })}>
        <Stack spacing={2}>
          <Typography variant="body2">{rows.length}개 선택 · {matched}개에 적용</Typography>
          {budget ? <>
            <SelectField label="예산 유형" choices={budgetLabels} value={budgetType} disabled={saving}
              onChange={event => setBudgetType(event.target.value)} />
            <TextField label="새 예산" autoFocus required value={amount} disabled={saving} onChange={event => setAmount(event.target.value)}
              helperText="항목당 동일한 금액 · 계정 통화의 최소 단위" slotProps={{ htmlInput: { inputMode: 'numeric', pattern: '[1-9][0-9]{0,18}' } }} />
            {matched !== rows.length && <Alert severity="info">
              선택한 예산 유형을 사용하는 광고 세트 {matched}개에 적용합니다.
            </Alert>}
          </> : action === 'ACTIVE' && <Alert severity="info">상위 설정과 일정에 따라 게재와 지출이 시작될 수 있습니다.</Alert>}
        </Stack>
  </ActionDialog>;
}
