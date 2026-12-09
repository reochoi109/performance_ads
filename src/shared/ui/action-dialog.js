import { useId } from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';

export default function ActionDialog({ title, children, onClose, onConfirm, confirmLabel,
  cancelLabel = '취소', busy = false, disabled = false, color = 'primary', maxWidth = 'sm', dividers = true }) {
  const titleId = useId();
  return <Dialog open maxWidth={maxWidth} aria-labelledby={titleId} onClose={busy ? undefined : onClose}>
    <form onSubmit={event => {
      event.preventDefault();
      if (!busy && !disabled) onConfirm(event);
    }}>
      <DialogTitle id={titleId}>{title}</DialogTitle>
      <DialogContent dividers={dividers}>{children}</DialogContent>
      <DialogActions>
        <Button type="button" onClick={onClose} disabled={busy}>{cancelLabel}</Button>
        <Button type="submit" variant="contained" color={color} disabled={busy || disabled}>{confirmLabel}</Button>
      </DialogActions>
    </form>
  </Dialog>;
}
