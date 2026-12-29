import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import DescriptionRoundedIcon from '@mui/icons-material/DescriptionRounded';
import { useOpdRegistration } from '../../hooks/useOpdRegistration';
import { useToast } from '../../../../shared/hooks/useToast';
import { useCertificatesForRegistration, useCreateCertificate, useDiscardCertificate } from '../../hooks/useCertificate';
import type { CertificateType } from '../../types/certificate.types';

export default function CertificateWorkspace() {
  const { opdRegistrationId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const regId = opdRegistrationId ? Number(opdRegistrationId) : undefined;
  const { data: registration, isLoading } = useOpdRegistration(regId);
  const { data: certificates, isFetching } = useCertificatesForRegistration(regId);
  const createMutation = useCreateCertificate();
  const discardMutation = useDiscardCertificate();

  const [certType, setCertType] = useState<CertificateType>('MEDICAL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [medicalDiagnosis, setMedicalDiagnosis] = useState('');
  const [fitnessRemark, setFitnessRemark] = useState('');
  const [dateOfDeath, setDateOfDeath] = useState('');
  const [timeOfDeath, setTimeOfDeath] = useState('');
  const [causeOfDeath, setCauseOfDeath] = useState('');
  const [certifyingConsultantName, setCertifyingConsultantName] = useState('');
  const [certifyingConsultantId, setCertifyingConsultantId] = useState('');

  const handleCreate = async () => {
    if (!registration) return;
    try {
      await createMutation.mutateAsync({
        siteId: registration.siteId,
        financialYear: registration.financialYear,
        certificateType: certType,
        opdRegistrationId: registration.id,
        uhidId: registration.uhidId,
        uhidNumber: registration.uhidNumber,
        patientName: registration.patientName,
        fromDate: certType === 'MEDICAL' ? fromDate : undefined,
        toDate: certType === 'MEDICAL' ? toDate : undefined,
        medicalDiagnosis: certType === 'MEDICAL' ? medicalDiagnosis : undefined,
        fitnessRemark: certType === 'MEDICAL' ? fitnessRemark : undefined,
        dateOfDeath: certType === 'DEATH' ? dateOfDeath : undefined,
        timeOfDeath: certType === 'DEATH' ? timeOfDeath : undefined,
        causeOfDeath: certType === 'DEATH' ? causeOfDeath : undefined,
        certifyingConsultantId: certType === 'DEATH' ? Number(certifyingConsultantId) : undefined,
        certifyingConsultantName: certType === 'DEATH' ? certifyingConsultantName : undefined,
      });
      showToast(`${certType === 'MEDICAL' ? 'Medical' : 'Death'} certificate created`, 'success');
      setFromDate('');
      setToDate('');
      setMedicalDiagnosis('');
      setFitnessRemark('');
      setDateOfDeath('');
      setTimeOfDeath('');
      setCauseOfDeath('');
      setCertifyingConsultantId('');
      setCertifyingConsultantName('');
    } catch (err) {
      showToast((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Unable to create certificate', 'error');
    }
  };

  const handleDiscard = async (id: number) => {
    const reason = window.prompt('Reason for discarding this certificate?');
    if (!reason) return;
    try {
      await discardMutation.mutateAsync({ id, reason });
      showToast('Certificate discarded', 'success');
    } catch {
      showToast('Unable to discard certificate', 'error');
    }
  };

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!registration) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">Registration not found.</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1 }}>
        <DescriptionRoundedIcon sx={{ color: '#2f80ff' }} />
        <Typography variant="h4" fontWeight={700}>
          Certificates
        </Typography>
        <Chip size="small" label={registration.registrationNumber} />
      </Stack>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        {registration.patientName}
      </Typography>

      <Card variant="outlined" sx={{ borderRadius: 2, mb: 3 }}>
        <CardContent>
          <ToggleButtonGroup
            value={certType}
            exclusive
            onChange={(_e, value) => value && setCertType(value)}
            size="small"
            sx={{ mb: 2 }}
          >
            <ToggleButton value="MEDICAL">Medical Certificate</ToggleButton>
            <ToggleButton value="DEATH">Death Certificate</ToggleButton>
          </ToggleButtonGroup>

          {certType === 'MEDICAL' ? (
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth type="date" label="From Date" InputLabelProps={{ shrink: true }} value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth type="date" label="To Date" InputLabelProps={{ shrink: true }} value={toDate} onChange={(e) => setToDate(e.target.value)} />
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth label="Diagnosis" value={medicalDiagnosis} onChange={(e) => setMedicalDiagnosis(e.target.value)} />
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth label="Fitness Remark" value={fitnessRemark} onChange={(e) => setFitnessRemark(e.target.value)} />
              </Grid>
            </Grid>
          ) : (
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth type="date" label="Date of Death" InputLabelProps={{ shrink: true }} value={dateOfDeath} onChange={(e) => setDateOfDeath(e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth type="time" label="Time of Death" InputLabelProps={{ shrink: true }} value={timeOfDeath} onChange={(e) => setTimeOfDeath(e.target.value)} />
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth label="Cause of Death" value={causeOfDeath} onChange={(e) => setCauseOfDeath(e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth type="number" label="Certifying Consultant ID" value={certifyingConsultantId} onChange={(e) => setCertifyingConsultantId(e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Certifying Consultant Name" value={certifyingConsultantName} onChange={(e) => setCertifyingConsultantName(e.target.value)} />
              </Grid>
            </Grid>
          )}

          <Stack direction="row" justifyContent="flex-end" sx={{ mt: 2 }}>
            <Button variant="contained" disabled={createMutation.isPending} onClick={handleCreate}>
              {createMutation.isPending ? <CircularProgress size={20} /> : 'Save Certificate'}
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <Typography variant="subtitle1" fontWeight={700} gutterBottom>
        Certificate History
      </Typography>
      {isFetching && <CircularProgress size={20} />}
      <Card variant="outlined" sx={{ borderRadius: 2 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Number</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Details</TableCell>
              <TableCell>Status</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {certificates?.map((cert) => (
              <TableRow key={cert.id} hover>
                <TableCell>{cert.certificateNumber}</TableCell>
                <TableCell><Chip size="small" label={cert.certificateType} /></TableCell>
                <TableCell>
                  {cert.certificateType === 'MEDICAL'
                    ? `${cert.fromDate} to ${cert.toDate} — ${cert.medicalDiagnosis}`
                    : `${cert.dateOfDeath} ${cert.timeOfDeath} — ${cert.causeOfDeath}`}
                </TableCell>
                <TableCell>
                  {cert.isCancelled ? <Chip size="small" color="error" label="Discarded" /> : <Chip size="small" color="success" label="Active" />}
                </TableCell>
                <TableCell>
                  {!cert.isCancelled && <Button size="small" color="error" onClick={() => handleDiscard(cert.id)}>Discard</Button>}
                </TableCell>
              </TableRow>
            ))}
            {certificates?.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  <Typography variant="body2" color="text.secondary">No certificates issued yet for this visit</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      <Stack direction="row" sx={{ mt: 3 }}>
        <Chip label="Back to Certificate Search" onClick={() => navigate('/opd/certificates')} variant="outlined" clickable />
      </Stack>
    </Box>
  );
}
