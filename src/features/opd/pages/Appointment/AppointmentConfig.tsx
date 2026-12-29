import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  Grid,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import { useAppContextStore } from '../../../context/store/appContextStore';
import { useToast } from '../../../../shared/hooks/useToast';
import { useConsultants, useServerDate } from '../../hooks/useAppointment';
import { useBlockableSlots, useChangeSlotStatus, useDeleteUnusedTokens } from '../../hooks/useAppointmentConfig';

export default function AppointmentConfig() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const selectedSite = useAppContextStore((state) => state.selectedSite);
  const siteId = selectedSite?.id ?? '';

  const { data: serverDate } = useServerDate();
  const [date, setDate] = useState('');
  const [consultantId, setConsultantId] = useState<number | ''>('');

  const effectiveDate = date || serverDate || '';
  const { data: consultants } = useConsultants(siteId, effectiveDate);
  const { data: slots, isFetching } = useBlockableSlots(siteId, consultantId !== '' ? consultantId : undefined, effectiveDate);
  const changeStatusMutation = useChangeSlotStatus();
  const deleteTokensMutation = useDeleteUnusedTokens();

  const handleToggle = (slotId: number, currentlyBlocked: boolean) => {
    changeStatusMutation.mutate(
      { slotId, block: !currentlyBlocked },
      {
        onError: (err) => {
          const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
          showToast(message || 'Unable to toggle slot', 'error');
        },
      },
    );
  };

  const handleCheckAll = (block: boolean) => {
    slots?.forEach((slot) => {
      if ((slot.status === 'BLOCK') !== block) {
        changeStatusMutation.mutate({ slotId: slot.id, block });
      }
    });
  };

  const handleDeleteStale = async () => {
    if (!window.confirm(`Delete all unused tokens before ${effectiveDate}${consultantId ? ' for this consultant' : ' across all consultants'}?`)) {
      return;
    }
    try {
      const count = await deleteTokensMutation.mutateAsync({
        siteId,
        beforeDate: effectiveDate,
        consultantId: consultantId !== '' ? consultantId : undefined,
      });
      showToast(`${count} unused tokens deleted`, 'success');
    } catch {
      showToast('Delete failed', 'error');
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1 }}>
        <Button startIcon={<ArrowBackRoundedIcon />} onClick={() => navigate('/opd/appointments')} size="small">
          Back to Board
        </Button>
      </Stack>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1 }}>
        <SettingsRoundedIcon sx={{ color: '#2f80ff' }} />
        <Typography variant="h4" fontWeight={700}>
          Appointment Slot Configuration
        </Typography>
      </Stack>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Manually block or release unbooked slots, and purge stale unused tokens.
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
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                type="date"
                label="Date"
                InputLabelProps={{ shrink: true }}
                value={effectiveDate}
                onChange={(event) => setDate(event.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <Button color="error" variant="outlined" onClick={handleDeleteStale} disabled={deleteTokensMutation.isPending}>
                {deleteTokensMutation.isPending ? <CircularProgress size={20} /> : 'Delete Stale Unused Tokens'}
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {!consultantId && <Alert severity="info">Select a consultant and date to view configurable slots.</Alert>}

      {isFetching && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
          <CircularProgress />
        </Box>
      )}

      {consultantId && slots && (
        <TableContainer component={Card} variant="outlined" sx={{ borderRadius: 2 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">
                  <FormControlLabel
                    control={<Checkbox onChange={(event) => handleCheckAll(!event.target.checked)} />}
                    label=""
                  />
                </TableCell>
                <TableCell>Token</TableCell>
                <TableCell>Time</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {slots.map((slot) => (
                <TableRow key={slot.id} hover>
                  <TableCell padding="checkbox">
                    <Checkbox
                      checked={slot.status === 'WAITING'}
                      onChange={() => handleToggle(slot.id, slot.status === 'BLOCK')}
                    />
                  </TableCell>
                  <TableCell>#{slot.tokenNo}</TableCell>
                  <TableCell>{slot.fromTime} - {slot.toTime}</TableCell>
                  <TableCell>{slot.status}</TableCell>
                </TableRow>
              ))}
              {slots.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} align="center">
                    <Typography variant="body2" color="text.secondary">No configurable slots for this date</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
}
