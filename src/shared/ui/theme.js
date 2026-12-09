'use client';

import CssBaseline from '@mui/material/CssBaseline';
import { createTheme, ThemeProvider } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: { main: '#1755d1', dark: '#103e9e', light: '#e8f0ff' },
    background: { default: '#f5f7fb', paper: '#ffffff' },
    text: { primary: '#162440', secondary: '#536581' },
    divider: '#dce4f0',
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
    h1: { fontSize: 'clamp(1.8rem, 3vw, 2.5rem)', fontWeight: 800, letterSpacing: '-.05em' },
    h2: { fontSize: '1.3rem', fontWeight: 750, letterSpacing: '-.025em' },
    button: { textTransform: 'none', fontWeight: 700 },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { borderRadius: 9, minHeight: 38 } } },
    MuiTableCell: { styleOverrides: { head: { fontWeight: 700, backgroundColor: '#eef3fb' } } },
    MuiListItemButton: { styleOverrides: { root: { '&.Mui-selected': { color: '#16449d', backgroundColor: '#e5eeff' } } } },
    MuiDialog: { defaultProps: { fullWidth: true } },
  },
});

export default function AdsTheme({ children }) {
  return <ThemeProvider theme={theme}><CssBaseline />{children}</ThemeProvider>;
}
