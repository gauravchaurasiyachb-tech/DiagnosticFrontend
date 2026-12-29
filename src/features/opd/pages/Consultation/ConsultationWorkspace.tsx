import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Box, Button, CircularProgress, Paper, Stack, Tab, Tabs, Typography } from '@mui/material';
import MedicalServicesRoundedIcon from '@mui/icons-material/MedicalServicesRounded';
import { useOpdRegistration } from '../../hooks/useOpdRegistration';
import { useConsultationByRegistration, useCreateConsultation, useSetApproval } from '../../hooks/useConsultation';
import { useAuthStore } from '../../../auth/store/authStore';
import { useToast } from '../../../../shared/hooks/useToast';
import PatientBanner from './components/PatientBanner';
import VitalsPanel from './components/VitalsPanel';
import ClinicalNotesPanel from './components/ClinicalNotesPanel';
import MedicineAdvicePanel from './components/MedicineAdvicePanel';
import ClinicalOrdersPanel from './components/ClinicalOrdersPanel';

export default function ConsultationWorkspace() {
  const { opdRegistrationId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const currentUser = useAuthStore((state) => state.user);
  const [activeTab, setActiveTab] = useState(0);

  const regId = opdRegistrationId ? Number(opdRegistrationId) : undefined;
  const { data: registration, isLoading: isLoadingRegistration } = useOpdRegistration(regId);
  const { data: consultation, isLoading: isLoadingConsultation, isError } = useConsultationByRegistration(regId);
  const createMutation = useCreateConsultation();
  const approvalMutation = useSetApproval();

  const handleStartConsultation = async () => {
    if (!registration) return;
    try {
      await createMutation.mutateAsync({
        siteId: registration.siteId,
        financialYear: registration.financialYear,
        opdRegistrationId: registration.id,
        uhidId: registration.uhidId,
        uhidNumber: registration.uhidNumber,
        patientName: registration.patientName,
        consultantId: registration.consultantId ?? 0,
        consultantName: registration.consultantName ?? 'Unassigned',
      });
    } catch {
      showToast('Unable to start consultation', 'error');
    }
  };

  const handleToggleApproval = async () => {
    if (!consultation) return;
    try {
      await approvalMutation.mutateAsync({
        id: consultation.id,
        data: { approved: consultation.approvalStatus !== 'APPROVED' },
      });
      showToast(consultation.approvalStatus === 'APPROVED' ? 'Approval revoked' : 'Consultation approved', 'success');
    } catch (err) {
      showToast((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Action failed', 'error');
    }
  };

  if (!regId) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="warning">No OPD registration specified.</Alert>
      </Box>
    );
  }

  if (isLoadingRegistration || isLoadingConsultation) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!consultation && (isError || !isLoadingConsultation)) {
    return (
      <Box sx={{ p: 3 }}>
        <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 3, maxWidth: 480, mx: 'auto' }}>
          <MedicalServicesRoundedIcon sx={{ fontSize: 56, color: '#2f80ff', mb: 2 }} />
          <Typography variant="h6" fontWeight={700} gutterBottom>
            No consultation started yet
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {registration ? `Start a new consultation for ${registration.patientName} (${registration.registrationNumber}).` : 'Registration not found.'}
          </Typography>
          <Stack direction="row" spacing={2} justifyContent="center">
            <Button variant="outlined" onClick={() => navigate('/opd/consultation')}>Back</Button>
            <Button variant="contained" disabled={!registration || createMutation.isPending} onClick={handleStartConsultation}>
              {createMutation.isPending ? <CircularProgress size={20} /> : 'Start Consultation'}
            </Button>
          </Stack>
        </Paper>
      </Box>
    );
  }

  if (!consultation) {
    return null;
  }

  const locked = consultation.approvalStatus === 'APPROVED';
  const canApprove = !locked || currentUser?.role === 'ADMIN' || String(currentUser?.id) === String(consultation.approvedBy);

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        Consultation Workspace
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
        Vitals, clinical notes, medicines, and orders — all in one place for this visit.
      </Typography>

      <PatientBanner
        consultation={consultation}
        canApprove={canApprove}
        onToggleApproval={handleToggleApproval}
        isSubmitting={approvalMutation.isPending}
      />

      <Tabs value={activeTab} onChange={(_e, v) => setActiveTab(v)} sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Tab label="Vitals" />
        <Tab label="Clinical Notes" />
        <Tab label="Medicines" />
        <Tab label="Investigations & Services" />
      </Tabs>

      {activeTab === 0 && <VitalsPanel consultationId={consultation.id} locked={locked} />}
      {activeTab === 1 && <ClinicalNotesPanel consultation={consultation} locked={locked} />}
      {activeTab === 2 && <MedicineAdvicePanel consultationId={consultation.id} locked={locked} />}
      {activeTab === 3 && <ClinicalOrdersPanel consultationId={consultation.id} locked={locked} />}
    </Box>
  );
}
