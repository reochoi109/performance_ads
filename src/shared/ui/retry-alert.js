import { Alert, Button } from '@mui/material';

export default function RetryAlert({ error, onRetry }) {
  return <Alert severity="warning" action={<Button color="inherit" size="small" onClick={onRetry}>다시 시도</Button>}>{error}</Alert>;
}
