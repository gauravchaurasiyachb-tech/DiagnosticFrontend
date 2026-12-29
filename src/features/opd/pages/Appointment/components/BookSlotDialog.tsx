import { useState } from 'react';
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useAppContextStore } from '../../../../context/store/appContextStore';
import { useUhidSearch } from '../../../hooks/useUhid';
import { useBookSlot } from '../../../hooks/useAppointment';
import PatientIdentityCard from '../../Registration/components/PatientIdentityCard';
import type { AppointmentSlotResponse } from '../../../types/appointment.types';
import type { UhidResponse } from '../../../types/registration.types';

interface BookSlotDialogProps {
  slot: AppointmentSlotResponse | null;
  onClose: () => void;
}

export default function BookSlotDialog({ slot, onClose }: BookSlotDialogProps) {
  const selectedSite = useAppContextStore((state) => state.selectedSite);
  const [query, setQuery] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<UhidResponse | null>(null);
  const { data: searchResults, isFetching } = useUhidSearch(selectedSite?.id ?? '', query);
  const bookMutation = useBookSlot();

  const handleClose = () => {
    setQuery('');
    setSelectedPatient(null);
    bookMutation.reset();
    onClose();
  };

  const handleBook = async () => {
    if (!slot || !selectedPatient) return;
    try {
      await bookMutation.mutateAsync({
        slotId: slot.id,
        data: {
          uhidId: selectedPatient.id,
          uhidNumber: selectedPatient.uhidNumber,
          patientName: selectedPatient.fullName,
        },
      });
      handleClose();
    } catch {
      // error surfaced via bookMutation.isError below
    }
  };

  return (
    <Dialog open={!!slot} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        Book Appointment {slot ? `— Token ${slot.tokenNo} (${slot.fromTime})` : ''}
      </DialogTitle>
      <DialogContent>
        {slot?.onLeave && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            Selected Consultant is on leave for this slot.
          </Alert>
        )}
        <TextField
          fullWidth
          placeholder="Search patient by name, mobile, or UHID"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          sx={{ mb: 2 }}
        />
        {isFetching && <CircularProgress size={20} />}
        {selectedPatient ? (
          <PatientIdentityCard patient={selectedPatient} onClick={() => setSelectedPatient(null)} />
        ) : (
          <Stack spacing={1}>
            {searchResults?.content.slice(0, 5).map((patient) => (
              <PatientIdentityCard key={patient.id} patient={patient} onClick={() => setSelectedPatient(patient)} />
            ))}
          </Stack>
        )}
        {bookMutation.isError && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {(bookMutation.error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
              'Booking failed'}
          </Alert>
        )}
        {!selectedPatient && query.length < 2 && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Type at least 2 characters to search for a patient.
          </Typography>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>Cancel</Button>
        <Button variant="contained" disabled={!selectedPatient || bookMutation.isPending} onClick={handleBook}>
          {bookMutation.isPending ? <CircularProgress size={20} /> : 'Book Slot'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
