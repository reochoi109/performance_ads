import 'dayjs/locale/ko';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { koKR } from '@mui/x-date-pickers/locales';

export default function KoreanDates({ children }) {
  return <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="ko"
    localeText={koKR.components.MuiLocalizationProvider.defaultProps.localeText}>{children}</LocalizationProvider>;
}
