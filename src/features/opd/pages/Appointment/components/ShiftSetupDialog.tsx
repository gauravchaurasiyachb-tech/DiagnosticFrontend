import { useState } from 'react';
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  MenuItem,
  TextField,
} from '@mui/material';
import { weekdayOptions } from '../../../constants/appointmentOptions';
import { useCreateConsultantShift } from '../../../hooks/useConsultantShift';
import type { Weekday } from '../../../types/appointment.types';

interface ShiftSetupDialogProps {
  open: boolean;
  onClose: () => void;
  siteId: string;
}

export default function ShiftSetupDialog({ open, onClose, siteId }: ShiftSetupDialogProps) {
  const [consultantId, setConsultantId] = useState('');
  const [consultantName, setConsultantName] = useState('');
  const [weekday, setWeekday] = useState<Weekday>('ALL_DAYS');
  const [fromTime, setFromTime] = useState('09:00');
  const [toTime, setToTime] = useState('13:00');
  const [slotMinutes, setSlotMinutes] = useState('5');
  const createShiftMutation = useCreateConsultantShift();

  const handleCreate = async () => {
    if (!consultantId || !consultantName) return;
    try {
      await createShiftMutation.mutateAsync({
        siteId,
        consultantId: Number(consultantId),
        consultantName,
        weekday,
        fromTime,
        toTime,
        slotMinutes: Number(slotMinutes),
      });
      onClose();
    } catch {
      // error shown below
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Add Consultant Shift</DialogTitle>
      <DialogContent>
        <Grid container spacing={2} sx={{ mt: 0.5 }}>
          <Grid item xs={6}>
            <TextField
              fullWidth
              type="number"
              label="Consultant ID"
              value={consultantId}
              onChange={(event) => setConsultantId(event.target.value)}
            />
          </Grid>
          <Grid item xs={6}>
            <TextField
              fullWidth
              label="Consultant Name"
              value={consultantName}
              onChange={(event) => setConsultantName(event.target.value)}
            />
          </Grid>
          <Grid item xs={6}>
            <TextField
              fullWidth
              select
              label="Weekday"
              value={weekday}
              onChange={(event) => setWeekday(event.target.value as Weekday)}
            >
              {weekdayOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={6}>
            <TextField
              fullWidth
              type="number"
              label="Slot Size (minutes)"
              value={slotMinutes}
              onChange={(event) => setSlotMinutes(event.target.value)}
            />
          </Grid>
          <Grid item xs={6}>
            <TextField
              fullWidth
              type="time"
              label="From Time"
              InputLabelProps={{ shrink: true }}
              value={fromTime}
              onChange={(event) => setFromTime(event.target.value)}
            />
          </Grid>
          <Grid item xs={6}>
            <TextField
              fullWidth
              type="time"
              label="To Time"
              InputLabelProps={{ shrink: true }}
              value={toTime}
              onChange={(event) => setToTime(event.target.value)}
            />
          </Grid>
          {createShiftMutation.isError && (
            <Grid item xs={12}>
              <Alert severity="error">Unable to save shift</Alert>
            </Grid>
          )}
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          disabled={!consultantId || !consultantName || createShiftMutation.isPending}
          onClick={handleCreate}
        >
          {createShiftMutation.isPending ? <CircularProgress size={20} /> : 'Save Shift'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
