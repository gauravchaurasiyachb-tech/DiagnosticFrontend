import { useState } from 'react';
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';
import { tokenBlockNatureOptions } from '../../../constants/appointmentOptions';
import { useGenerateList } from '../../../hooks/useAppointment';
import type { TokenBlockNature } from '../../../types/appointment.types';

interface GenerateListDialogProps {
  open: boolean;
  onClose: () => void;
  siteId: string;
  consultantId?: number;
  consultantName?: string;
  defaultDate: string;
}

export default function GenerateListDialog({ open, onClose, siteId, consultantId, consultantName, defaultDate }: GenerateListDialogProps) {
  const [date, setDate] = useState(defaultDate);
  const [tokenBlockNature, setTokenBlockNature] = useState<TokenBlockNature>('NONE');
  const generateMutation = useGenerateList();

  const handleGenerate = async () => {
    if (!consultantId || !consultantName) return;
    try {
      await generateMutation.mutateAsync({ siteId, consultantId, consultantName, date, tokenBlockNature });
      onClose();
    } catch {
      // error shown below
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Generate Appointment List</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField
            fullWidth
            type="date"
            label="Date"
            InputLabelProps={{ shrink: true }}
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
          <TextField
            fullWidth
            select
            label="Token Blocking"
            value={tokenBlockNature}
            onChange={(event) => setTokenBlockNature(event.target.value as TokenBlockNature)}
          >
            {tokenBlockNatureOptions.map((option) => (
              <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
            ))}
          </TextField>
          {generateMutation.isError && (
            <Alert severity="error">
              {(generateMutation.error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                'Unable to generate list for this date'}
            </Alert>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" disabled={!consultantId || generateMutation.isPending} onClick={handleGenerate}>
          {generateMutation.isPending ? <CircularProgress size={20} /> : 'Generate'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
