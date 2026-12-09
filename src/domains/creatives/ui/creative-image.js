import { useState } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import ImageOutlined from '@mui/icons-material/ImageOutlined';

export default function CreativeImage({ url, fallback, name, thumbnail = false }) {
  const [failed, setFailed] = useState([]);
  const available = [url, fallback].find(value => value && !failed.includes(value));
  const size = thumbnail ? 52 : '100%';
  const frame = { width: size, height: thumbnail ? 52 : undefined, aspectRatio: '1', borderRadius: 1.5,
    bgcolor: 'background.default', border: '1px solid', borderColor: 'divider', flexShrink: 0 };
  return available ? <Box component="img" src={available} alt={thumbnail ? '' : name} loading="lazy"
    referrerPolicy="no-referrer" onError={() => setFailed(previous => [...previous, available])}
    sx={{ ...frame, display: 'block', objectFit: thumbnail ? 'cover' : 'contain' }} /> :
    <Stack component="span" spacing={1} sx={{ ...frame, justifyContent: 'center', alignItems: 'center', color: 'text.secondary' }}>
      <ImageOutlined aria-hidden />{!thumbnail && <Typography variant="caption">이미지 미리보기 없음</Typography>}
    </Stack>;
}
