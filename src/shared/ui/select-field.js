import { MenuItem, TextField } from '@mui/material';

export default function SelectField({ choices, value, emptyLabel, preserveUnknown = false, ...props }) {
  return <TextField {...props} select value={value}>
    {emptyLabel && <MenuItem value="">{emptyLabel}</MenuItem>}
    {preserveUnknown && value && !Object.hasOwn(choices, value) && <MenuItem value={value}>{value}</MenuItem>}
    {Object.entries(choices).map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
  </TextField>;
}
