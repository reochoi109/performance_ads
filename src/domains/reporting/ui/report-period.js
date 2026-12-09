'use client';

import { useState } from 'react';
import { Button, Stack } from '@mui/material';
import dayjs from 'dayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { reportPeriods, validReportDate } from '../metrics.js';
import KoreanDates from '../../../shared/ui/korean-dates.js';
import SelectField from '../../../shared/ui/select-field.js';

export default function ReportPeriod({ value, onChange, dateStart, dateEnd }) {
  const [mode, setMode] = useState(value.period);
  const [dates, setDates] = useState({ since: value.since ? dayjs(value.since) : null, until: value.until ? dayjs(value.until) : null });
  const dateStrings = { since: dates.since?.format('YYYY-MM-DD'), until: dates.until?.format('YYYY-MM-DD') };
  const valid = validReportDate(dateStrings.since) && validReportDate(dateStrings.until) && dateStrings.since <= dateStrings.until;
  function select(period) {
    if (period === 'custom') {
      if (!dates.since && !dates.until && dateStart && dateEnd) setDates({ since: dayjs(dateStart), until: dayjs(dateEnd) });
    } else onChange({ period });
    setMode(period);
  }
  return <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.5} sx={{ alignItems: { lg: 'flex-start' } }}>
    <SelectField size="small" label="조회 기간" choices={reportPeriods} value={mode} onChange={event => select(event.target.value)} sx={{ minWidth: 145 }} />
    {mode === 'custom' && <KoreanDates>
      <Stack component="form" direction={{ xs: 'column', sm: 'row' }} spacing={1}
        onSubmit={event => { event.preventDefault(); if (valid) onChange({ period: 'custom', ...dateStrings }); }}>
        <DatePicker label="시작일" value={dates.since} format="YYYY-MM-DD" maxDate={dates.until?.isValid() ? dates.until : undefined}
          onChange={value => setDates(previous => ({ ...previous, since: value }))} slotProps={{ textField: { size: 'small', sx: { width: { xs: '100%', sm: 166 } } } }} />
        <DatePicker label="종료일" value={dates.until} format="YYYY-MM-DD" minDate={dates.since?.isValid() ? dates.since : undefined}
          onChange={value => setDates(previous => ({ ...previous, until: value }))} slotProps={{ textField: { size: 'small', sx: { width: { xs: '100%', sm: 166 } } } }} />
        <Button variant="contained" type="submit" disabled={!valid}>적용</Button>
      </Stack>
    </KoreanDates>}
  </Stack>;
}
