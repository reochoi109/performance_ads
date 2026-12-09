import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import AdsTheme from '../src/shared/ui/theme.js';

export const metadata = { title: '메타 광고 관리', description: '캠페인, 광고 세트 및 광고 관리' };

export default function Layout({ children }) {
  return <html lang="ko"><body><AppRouterCacheProvider><AdsTheme>{children}</AdsTheme></AppRouterCacheProvider></body></html>;
}
