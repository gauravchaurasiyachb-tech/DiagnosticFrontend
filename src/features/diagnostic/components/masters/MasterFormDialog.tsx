import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  TextField,
} from '@mui/material';
import type { MasterValue } from '../../services/diagnosticTestService';

export type MasterFieldName =
  | 'name'
  | 'shortName'
  | 'description'
  | 'numericCode'
  | 'printSerialNo'
  | 'taxPercent'
  | 'parentId'
  | 'rateEditable'
  | 'nightCharge';

export type MasterFieldConfig = {
  name: MasterFieldName;
  label: string;
  required?: boolean;
  placeholder?: string;
  multiline?: boolean;
  type?: 'text' | 'number' | 'boolean' | 'select';
  options?: { value: string; label: string }[];
};

export type MasterFormValues = {
  name: string;
  shortName?: string;
  description?: string;
  numericCode?: string;
  printSerialNo?: string;
  taxPercent?: string;
  parentId?: string;
  rateEditable: boolean;
  nightCharge: boolean;
  isActive: boolean;
};

type Props = {
  open: boolean;
  title: string;
  fields: MasterFieldConfig[];
  editingValue: MasterValue | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: MasterFormValues) => void;
};

const emptyValues = (editingValue: MasterValue | null): MasterFormValues => ({
  name: editingValue?.name ?? '',
  shortName: editingValue?.shortName ?? '',
  description: editingValue?.description ?? '',
  numericCode: editingValue?.numericCode ?? '',
  printSerialNo: editingValue?.printSerialNo?.toString() ?? '',
  taxPercent: editingValue?.taxPercent?.toString() ?? '',
  parentId: editingValue?.parentId?.toString() ?? '',
  rateEditable: Boolean(editingValue?.rateEditable),
  nightCharge: Boolean(editingValue?.nightCharge),
  isActive: editingValue?.isActive ?? true,
});

export default function MasterFormDialog({
  open,
  title,
  fields,
  editingValue,
  saving,
  onClose,
  onSubmit,
}: Props) {
  const initialValues = useMemo(() => emptyValues(editingValue), [editingValue]);
  const [values, setValues] = useState<MasterFormValues>(initialValues);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (open) {
      setValues(initialValues);
      setFormError('');
    }
  }, [open, initialValues]);

  const updateField = (field: keyof MasterFormValues, value: string | boolean) => {
    setValues((current) => ({ ...current, [field]: value }));
    setFormError('');
  };

  const handleSubmit = () => {
    const missing = fields.find((field) => field.required && field.type !== 'boolean' && !String(values[field.name] ?? '').trim());
    if (missing) {
      setFormError(`${missing.label} is required`);
      return;
    }
    if (values.taxPercent && Number(values.taxPercent) > 100) {
      setFormError('Tax percent cannot be more than 100');
      return;
    }
    if (values.printSerialNo && Number(values.printSerialNo) < 1) {
      setFormError('Print serial number must be at least 1');
      return;
    }
    onSubmit({
      ...values,
      name: values.name.trim(),
      shortName: values.shortName?.trim() || undefined,
      description: values.description?.trim() || undefined,
      numericCode: values.numericCode?.trim() || undefined,
      printSerialNo: values.printSerialNo?.trim() || undefined,
      taxPercent: values.taxPercent?.trim() || undefined,
      parentId: values.parentId || undefined,
    });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{editingValue ? `Edit ${title}` : `Add ${title}`}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {formError ? <Alert severity="error">{formError}</Alert> : null}
          {fields.map((field) => field.type === 'boolean' ? (
            <FormControlLabel
              key={field.name}
              control={
                <Switch
                  checked={Boolean(values[field.name])}
                  onChange={(event) => updateField(field.name, event.target.checked)}
                />
              }
              label={field.label}
            />
          ) : field.type === 'select' ? (
            <TextField
              key={field.name}
              select
              fullWidth
              label={field.label}
              value={String(values[field.name] ?? '')}
              onChange={(event) => updateField(field.name, event.target.value)}
            >
              <MenuItem value="">None</MenuItem>
              {(field.options ?? []).map((option) => (
                <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
              ))}
            </TextField>
          ) : (
            <TextField
              key={field.name}
              fullWidth
              type={field.type === 'number' ? 'number' : 'text'}
              label={field.label}
              required={Boolean(field.required)}
              placeholder={field.placeholder}
              multiline={Boolean(field.multiline)}
              minRows={field.multiline ? 2 : undefined}
              value={String(values[field.name] ?? '')}
              onChange={(event) => updateField(field.name, event.target.value)}
              error={Boolean(formError) && field.required && !String(values[field.name] ?? '').trim()}
              helperText={field.required && !String(values[field.name] ?? '').trim() && formError ? formError : ' '}
            />
          ))}
          <FormControlLabel
            control={<Switch checked={values.isActive} onChange={(event) => updateField('isActive', event.target.checked)} />}
            label="Active"
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={saving}>
          {saving ? 'Saving...' : editingValue ? 'Update' : 'Save'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
