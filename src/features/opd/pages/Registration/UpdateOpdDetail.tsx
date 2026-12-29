import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Paper,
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
import EditNoteRoundedIcon from '@mui/icons-material/EditNoteRounded';
import { useToast } from '../../../../shared/hooks/useToast';
import { useOpdRegistration } from '../../hooks/useOpdRegistration';
import { useAuditLog, useReassignConsultant, useUpdateReferredBy } from '../../hooks/useUpdateOpdDetail';
import { opdRegistrationService } from '../../services/opdRegistrationService';
import type { OpdRegistrationResponse } from '../../types/registration.types';

type ApiError = { response?: { data?: { message?: string } } };

export default function UpdateOpdDetail() {
  const { registrationId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [searchNumber, setSearchNumber] = useState('');
  const [resolvedId, setResolvedId] = useState<number | undefined>(registrationId ? Number(registrationId) : undefined);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [newReferredBy, setNewReferredBy] = useState('');
  const [newConsultantId, setNewConsultantId] = useState('');
  const [newConsultantName, setNewConsultantName] = useState('');

  const { data: registration, isLoading } = useOpdRegistration(resolvedId);
  const { data: auditLog } = useAuditLog(resolvedId);
  const updateReferredByMutation = useUpdateReferredBy();
  const reassignConsultantMutation = useReassignConsultant();

  const handleSearch = async () => {
    setSearchError(null);
    try {
      const result: OpdRegistrationResponse = await opdRegistrationService.getByNumber(searchNumber);
      setResolvedId(result.id);
      navigate(`/opd/registration/${result.id}/edit`, { replace: true });
    } catch {
      setSearchError('No registration found for that number');
    }
  };

  const handleUpdateReferredBy = async () => {
    if (!resolvedId || !newReferredBy) return;
    try {
      await updateReferredByMutation.mutateAsync({ id: resolvedId, newReferredBy });
      showToast('Referred-by updated', 'success');
      setNewReferredBy('');
    } catch (err) {
      showToast((err as ApiError).response?.data?.message || 'Update failed', 'error');
    }
  };

  const handleReassignConsultant = async () => {
    if (!resolvedId || !newConsultantId) return;
    try {
      await reassignConsultantMutation.mutateAsync({
        id: resolvedId,
        data: { newConsultantId: Number(newConsultantId), newConsultantName },
      });
      showToast('Consultant reassigned', 'success');
      setNewConsultantId('');
      setNewConsultantName('');
    } catch (err) {
      showToast((err as ApiError).response?.data?.message || 'Update failed', 'error');
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1 }}>
        <EditNoteRoundedIcon sx={{ color: '#2f80ff' }} />
        <Typography variant="h4" fontWeight={700}>
          Update OPD Detail
        </Typography>
      </Stack>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Correct the referring doctor or reassign the consultant on a saved OPD registration.
      </Typography>

      {!resolvedId && (
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 2, maxWidth: 480 }}>
          <Typography variant="subtitle1" fontWeight={700} gutterBottom>
            Find a Registration
          </Typography>
          <Stack direction="row" spacing={1}>
            <TextField
              fullWidth
              label="Registration Number"
              value={searchNumber}
              onChange={(event) => setSearchNumber(event.target.value)}
            />
            <Button variant="contained" onClick={handleSearch}>
              Find
            </Button>
          </Stack>
          {searchError && <Alert severity="error" sx={{ mt: 2 }}>{searchError}</Alert>}
        </Paper>
      )}

      {isLoading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {registration && (
        <>
          <Card variant="outlined" sx={{ mb: 3, borderRadius: 2 }}>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="h6" fontWeight={700}>
                  {registration.patientName}
                </Typography>
                <Chip label={registration.registrationCategory} color="primary" size="small" />
              </Stack>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={6} sm={3}>
                  <Typography variant="caption" color="text.secondary">Registration No.</Typography>
                  <Typography variant="body2" fontWeight={600}>{registration.registrationNumber}</Typography>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Typography variant="caption" color="text.secondary">UHID</Typography>
                  <Typography variant="body2" fontWeight={600}>{registration.uhidNumber}</Typography>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Typography variant="caption" color="text.secondary">Organization</Typography>
                  <Typography variant="body2" fontWeight={600}>{registration.organizationName}</Typography>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Typography variant="caption" color="text.secondary">Referred By</Typography>
                  <Typography variant="body2" fontWeight={600}>{registration.referredBy}</Typography>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Typography variant="caption" color="text.secondary">Consultant</Typography>
                  <Typography variant="body2" fontWeight={600}>{registration.consultantName || '—'}</Typography>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Typography variant="caption" color="text.secondary">Bill Status</Typography>
                  <Chip
                    size="small"
                    label={registration.billApproved ? 'Approved' : 'Not Approved'}
                    color={registration.billApproved ? 'success' : 'default'}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {registration.billApproved && (
            <Alert severity="warning" sx={{ mb: 3 }}>
              This registration's bill is approved — changes are blocked from this screen.
            </Alert>
          )}

          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} md={6}>
              <Paper variant="outlined" sx={{ p: 3, borderRadius: 2, height: '100%' }}>
                <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                  Change Referred By
                </Typography>
                <TextField
                  fullWidth
                  label="New Referred By"
                  value={newReferredBy}
                  onChange={(event) => setNewReferredBy(event.target.value)}
                  sx={{ mb: 2 }}
                />
                <Button
                  variant="contained"
                  disabled={!newReferredBy || registration.billApproved || updateReferredByMutation.isPending}
                  onClick={handleUpdateReferredBy}
                >
                  {updateReferredByMutation.isPending ? <CircularProgress size={20} /> : 'Update Referred By'}
                </Button>
              </Paper>
            </Grid>
            <Grid item xs={12} md={6}>
              <Paper variant="outlined" sx={{ p: 3, borderRadius: 2, height: '100%' }}>
                <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                  Reassign Consultant
                </Typography>
                <Stack spacing={2}>
                  <TextField
                    fullWidth
                    type="number"
                    label="New Consultant ID"
                    value={newConsultantId}
                    onChange={(event) => setNewConsultantId(event.target.value)}
                  />
                  <TextField
                    fullWidth
                    label="New Consultant Name"
                    value={newConsultantName}
                    onChange={(event) => setNewConsultantName(event.target.value)}
                  />
                </Stack>
                <Button
                  variant="contained"
                  sx={{ mt: 2 }}
                  disabled={!newConsultantId || registration.billApproved || reassignConsultantMutation.isPending}
                  onClick={handleReassignConsultant}
                >
                  {reassignConsultantMutation.isPending ? <CircularProgress size={20} /> : 'Reassign Consultant'}
                </Button>
              </Paper>
            </Grid>
          </Grid>

          <Typography variant="subtitle1" fontWeight={700} gutterBottom>
            Modification History
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Change</TableCell>
                  <TableCell>Old Value</TableCell>
                  <TableCell>New Value</TableCell>
                  <TableCell>Changed At</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {auditLog?.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>{entry.changeType.replace(/_/g, ' ')}</TableCell>
                    <TableCell>{entry.oldValueJson}</TableCell>
                    <TableCell>{entry.newValueJson}</TableCell>
                    <TableCell>{new Date(entry.changedAt).toLocaleString()}</TableCell>
                  </TableRow>
                ))}
                {auditLog?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} align="center">
                      <Typography variant="body2" color="text.secondary">No modifications yet</Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </>
      )}
    </Box>
  );
}
