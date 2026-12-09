'use client';

import Link from 'next/link';
import { Avatar, Box, Button, Paper, Stack, Typography } from '@mui/material';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import BarChartRounded from '@mui/icons-material/BarChartRounded';
import CampaignOutlined from '@mui/icons-material/CampaignOutlined';
import LoginRounded from '@mui/icons-material/LoginRounded';
import SpaceDashboardOutlined from '@mui/icons-material/SpaceDashboardOutlined';

export default function LoginScreen() {
  return <Box component="main" sx={{ display: 'grid', placeItems: 'center', minHeight: '100dvh', p: { xs: 2, sm: 4 } }}>
    <Paper variant="outlined" sx={{ width: '100%', maxWidth: 960, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
      borderRadius: { xs: 4, sm: 6 }, overflow: 'hidden' }}>
      <Stack spacing={{ xs: 2.5, md: 8 }} sx={{ bgcolor: '#142a57', color: 'white', p: { xs: 3, sm: 5, md: 6 }, justifyContent: 'space-between' }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Avatar variant="rounded" sx={{ bgcolor: '#2956a8', color: 'white', borderRadius: 2.5 }}><SpaceDashboardOutlined fontSize="small" /></Avatar>
          <Typography sx={{ fontWeight: 750 }}>메타 광고 관리</Typography>
        </Stack>
        <Stack spacing={2.5} sx={{ display: { xs: 'none', md: 'flex' } }}>
          <Typography component="h2" sx={{ fontSize: '2rem', fontWeight: 800, lineHeight: 1.3, letterSpacing: '-.055em', wordBreak: 'keep-all', textWrap: 'balance' }}>캠페인 운영과 성과 비교를 한곳에서</Typography>
          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}><CampaignOutlined fontSize="small" /><Typography>계정별 캠페인과 소재 관리</Typography></Stack>
          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}><BarChartRounded fontSize="small" /><Typography>지출과 웹사이트 예약 성과 비교</Typography></Stack>
        </Stack>
      </Stack>
      <Stack spacing={3} sx={{ p: { xs: 3, sm: 5, md: 6 }, justifyContent: 'center', minHeight: { md: 460 } }}>
        <Stack spacing={1}>
          <Typography variant="h1" component="h1">로그인</Typography>
          <Typography id="login-preview" color="text.secondary" variant="body2">Meta 계정 로그인은 준비 중입니다.</Typography>
        </Stack>
        <Button variant="contained" size="large" startIcon={<LoginRounded />} disabled aria-describedby="login-preview">Meta 계정으로 로그인</Button>
        <Button component={Link} href="/" variant="outlined" size="large" endIcon={<ArrowForwardRounded />}>대시보드 둘러보기</Button>
      </Stack>
    </Paper>
  </Box>;
}
