'use client';

import CssBaseline from '@mui/material/CssBaseline';
import { createTheme, ThemeProvider } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: { main: '#1755d1', dark: '#103e9e', light: '#e8f0ff' },
    background: { default: '#f4f7fc', paper: '#ffffff' },
    text: { primary: '#162440', secondary: '#536581' },
    divider: '#dde5f2',
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
    h1: { fontSize: 'clamp(1.9rem, 4vw, 2.75rem)', fontWeight: 750, letterSpacing: '-.05em' },
    h2: { fontSize: '1.3rem', fontWeight: 750, letterSpacing: '-.025em' },
    button: { textTransform: 'none', fontWeight: 700 },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { borderRadius: 9, minHeight: 38 } } },
    MuiTableCell: { styleOverrides: { head: { fontWeight: 700, backgroundColor: '#f3f7ff' } } },
    MuiDialog: { defaultProps: { fullWidth: true } },
  },
});

export default function AdsTheme({ children }) {
  return <ThemeProvider theme={theme}><CssBaseline />{children}</ThemeProvider>;
}
