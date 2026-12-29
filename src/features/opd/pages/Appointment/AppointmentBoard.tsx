import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  FormControlLabel,
  Grid,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import FactCheckRoundedIcon from '@mui/icons-material/FactCheckRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import { useAppContextStore } from '../../../context/store/appContextStore';
import { useToast } from '../../../../shared/hooks/useToast';
import { useConsultants, useSchedule, useServerDate, useSlots, useCancelSlot } from '../../hooks/useAppointment';
import { slotStatusColors } from '../../constants/appointmentOptions';
import BookSlotDialog from './components/BookSlotDialog';
import GenerateListDialog from './components/GenerateListDialog';
import ShiftSetupDialog from './components/ShiftSetupDialog';
import type { AppointmentSlotResponse } from '../../types/appointment.types';

export default function AppointmentBoard() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const selectedSite = useAppContextStore((state) => state.selectedSite);
  const siteId = selectedSite?.id ?? '';

  const { data: serverDate } = useServerDate();
  const [anchorDate, setAnchorDate] = useState<string | null>(null);
  const [consultantId, setConsultantId] = useState<number | ''>('');
  const [vacantOnly, setVacantOnly] = useState(false);
  const [bookingSlot, setBookingSlot] = useState<AppointmentSlotResponse | null>(null);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [shiftSetupOpen, setShiftSetupOpen] = useState(false);

  useEffect(() => {
    if (serverDate && !anchorDate) {
      setAnchorDate(serverDate);
    }
  }, [serverDate, anchorDate]);

  const { data: consultants } = useConsultants(siteId, anchorDate ?? '');

  useEffect(() => {
    if (consultants && consultants.length > 0 && consultantId === '') {
      setConsultantId(consultants[0].consultantId);
    }
  }, [consultants, consultantId]);

  const selectedConsultant = consultants?.find((c) => c.consultantId === consultantId);

  const { data: schedule, isFetching: isScheduleLoading } = useSchedule(
    siteId,
    consultantId !== '' ? consultantId : undefined,
    anchorDate ?? undefined,
  );
  const scheduleDates = useMemo(() => schedule?.map((d) => d.date) ?? [], [schedule]);
  const { data: slots, isFetching: isSlotsLoading } = useSlots(
    siteId,
    consultantId !== '' ? consultantId : undefined,
    scheduleDates,
    vacantOnly,
  );
  const cancelMutation = useCancelSlot();

  const slotsByDate = useMemo(() => {
    const map = new Map<string, AppointmentSlotResponse[]>();
    slots?.forEach((slot) => {
      const list = map.get(slot.appointmentDate) ?? [];
      list.push(slot);
      map.set(slot.appointmentDate, list);
    });
    return map;
  }, [slots]);

  const handleSlotClick = (slot: AppointmentSlotResponse) => {
    if (slot.status === 'BLOCK') {
      showToast('Access Denied — this slot is blocked', 'error');
      return;
    }
    if (slot.status === 'CANCEL' || slot.status === 'POSTPONE') {
      return;
    }
    if (slot.onLeave) {
      showToast('Selected Consultant is on leave', 'warning');
      return;
    }
    if (slot.uhidId) {
      if (window.confirm(`Cancel appointment for ${slot.patientName} (Token ${slot.tokenNo})?`)) {
        cancelMutation.mutate({ slotId: slot.id, data: { reason: 'Cancelled from appointment board' } });
      }
      return;
    }
    setBookingSlot(slot);
  };

  const shiftDate = (days: number) => {
    if (!anchorDate) return;
    const next = new Date(anchorDate);
    next.setDate(next.getDate() + days);
    setAnchorDate(next.toISOString().slice(0, 10));
  };

  if (!selectedSite) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="warning">Select a site to view the appointment board.</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1 }}>
        <FactCheckRoundedIcon sx={{ color: '#2f80ff' }} />
        <Typography variant="h4" fontWeight={700}>
          Appointment & Token Board
        </Typography>
      </Stack>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        View the consultant's day-wise slot grid, generate token lists, and book or cancel appointments.
      </Typography>

      <Card variant="outlined" sx={{ mb: 3, borderRadius: 2 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                select
                label="Consultant"
                value={consultantId}
                onChange={(event) => setConsultantId(Number(event.target.value))}
              >
                {consultants?.map((c) => (
                  <MenuItem key={c.consultantId} value={c.consultantId}>{c.consultantName}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                type="date"
                label="Anchor Date"
                InputLabelProps={{ shrink: true }}
                value={anchorDate ?? ''}
                onChange={(event) => setAnchorDate(event.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={5}>
              <Stack direction="row" spacing={1} justifyContent={{ sm: 'flex-end' }}>
                <Tooltip title="Previous 5 days">
                  <Button variant="outlined" onClick={() => shiftDate(-5)}><ChevronLeftRoundedIcon /></Button>
                </Tooltip>
                <Tooltip title="Next day">
                  <Button variant="outlined" onClick={() => shiftDate(1)}><ChevronRightRoundedIcon /></Button>
                </Tooltip>
                <Tooltip title="Refresh">
                  <Button variant="outlined" onClick={() => setAnchorDate(anchorDate)}><RefreshRoundedIcon /></Button>
                </Tooltip>
                <Button variant="outlined" startIcon={<SettingsRoundedIcon />} onClick={() => setShiftSetupOpen(true)}>
                  Add Shift
                </Button>
                <Button variant="contained" onClick={() => setGenerateOpen(true)} disabled={!consultantId}>
                  Generate List
                </Button>
              </Stack>
            </Grid>
            <Grid item xs={12}>
              <Stack direction="row" spacing={2} alignItems="center">
                <FormControlLabel
                  control={<Switch checked={vacantOnly} onChange={(event) => setVacantOnly(event.target.checked)} />}
                  label="Vacant slots only"
                />
                <Button size="small" onClick={() => navigate('/opd/appointments/config')}>
                  Slot Configuration →
                </Button>
              </Stack>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {(!consultants || consultants.length === 0) && (
        <Alert severity="info" sx={{ mb: 3 }}>
          No consultants have a shift configured yet. Click "Add Shift" to set one up before generating a token list.
        </Alert>
      )}

      {(isScheduleLoading || isSlotsLoading) && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      )}

      <Grid container spacing={2}>
        {schedule?.map((day) => (
          <Grid item xs={12} md={6} lg={4} key={day.date}>
            <Card variant="outlined" sx={{ borderRadius: 2, height: '100%' }}>
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Typography variant="subtitle1" fontWeight={700}>
                    {new Date(day.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}
                  </Typography>
                  {day.onLeave && <Chip size="small" color="warning" label="Leave" />}
                </Stack>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {(slotsByDate.get(day.date) ?? []).map((slot) => (
                    <Tooltip
                      key={slot.id}
                      title={slot.uhidId ? `${slot.patientName} (${slot.uhidNumber})` : slot.status}
                    >
                      <Chip
                        label={`#${slot.tokenNo} ${slot.fromTime}`}
                        onClick={() => handleSlotClick(slot)}
                        sx={{
                          bgcolor: slot.uhidId ? '#c8e6c9' : slotStatusColors[slot.status],
                          border: slot.onLeave ? '1px solid #ef4444' : undefined,
                        }}
                      />
                    </Tooltip>
                  ))}
                  {(slotsByDate.get(day.date) ?? []).length === 0 && (
                    <Typography variant="body2" color="text.secondary">
                      No list generated for this date
                    </Typography>
                  )}
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <BookSlotDialog slot={bookingSlot} onClose={() => setBookingSlot(null)} />
      <GenerateListDialog
        open={generateOpen}
        onClose={() => setGenerateOpen(false)}
        siteId={siteId}
        consultantId={consultantId !== '' ? consultantId : undefined}
        consultantName={selectedConsultant?.consultantName}
        defaultDate={anchorDate ?? ''}
      />
      <ShiftSetupDialog open={shiftSetupOpen} onClose={() => setShiftSetupOpen(false)} siteId={siteId} />
    </Box>
  );
}
