import { useEffect, useState } from 'react';
import {
  Alert,
  Autocomplete,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Grid,
  Stack,
  TextField,
} from '@mui/material';
import { useToast } from '../../../../../shared/hooks/useToast';
import { useUpdateConsultation } from '../../../hooks/useConsultation';
import type { ConsultationRequest, ConsultationResponse } from '../../../types/consultation.types';

interface ClinicalNotesPanelProps {
  consultation: ConsultationResponse;
  locked: boolean;
}

export default function ClinicalNotesPanel({ consultation, locked }: ClinicalNotesPanelProps) {
  const { showToast } = useToast();
  const updateMutation = useUpdateConsultation();

  const [diagnosis, setDiagnosis] = useState(consultation.diagnosis ?? '');
  const [chiefComplaints, setChiefComplaints] = useState(consultation.chiefComplaints ?? '');
  const [historyNotes, setHistoryNotes] = useState(consultation.historyNotes ?? '');
  const [examinationFindings, setExaminationFindings] = useState(consultation.examinationFindings ?? '');
  const [allergies, setAllergies] = useState<string[]>(consultation.allergies ?? []);
  const [referredToConsultantName, setReferredToConsultantName] = useState(consultation.referredToConsultantName ?? '');
  const [referralRemark, setReferralRemark] = useState(consultation.referralRemark ?? '');
  const [nextFollowUpDate, setNextFollowUpDate] = useState(consultation.nextFollowUpDate ?? '');

  useEffect(() => {
    setDiagnosis(consultation.diagnosis ?? '');
    setChiefComplaints(consultation.chiefComplaints ?? '');
    setHistoryNotes(consultation.historyNotes ?? '');
    setExaminationFindings(consultation.examinationFindings ?? '');
    setAllergies(consultation.allergies ?? []);
    setReferredToConsultantName(consultation.referredToConsultantName ?? '');
    setReferralRemark(consultation.referralRemark ?? '');
    setNextFollowUpDate(consultation.nextFollowUpDate ?? '');
  }, [consultation]);

  const handleSave = async () => {
    const payload: ConsultationRequest = {
      siteId: consultation.siteId,
      financialYear: consultation.financialYear,
      opdRegistrationId: consultation.opdRegistrationId,
      uhidId: consultation.uhidId,
      uhidNumber: consultation.uhidNumber,
      patientName: consultation.patientName,
      consultantId: consultation.consultantId,
      consultantName: consultation.consultantName,
      consultationDateTime: consultation.consultationDateTime,
      diagnosis,
      chiefComplaints,
      historyNotes,
      examinationFindings,
      allergies,
      referredToConsultantName: referredToConsultantName || undefined,
      referralRemark: referralRemark || undefined,
      nextFollowUpDate: nextFollowUpDate || undefined,
    };
    try {
      await updateMutation.mutateAsync({ id: consultation.id, data: payload });
      showToast('Clinical notes saved', 'success');
    } catch {
      showToast('Unable to save notes', 'error');
    }
  };

  return (
    <Card variant="outlined" sx={{ borderRadius: 2 }}>
      <CardContent>
        {locked && <Alert severity="info" sx={{ mb: 2 }}>Consultation is approved — revoke approval to edit notes.</Alert>}
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Diagnosis / Case"
              value={diagnosis}
              onChange={(event) => setDiagnosis(event.target.value)}
              disabled={locked}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              type="date"
              label="Next Follow-up Date"
              InputLabelProps={{ shrink: true }}
              value={nextFollowUpDate}
              onChange={(event) => setNextFollowUpDate(event.target.value)}
              disabled={locked}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              multiline
              rows={2}
              label="Chief Complaints"
              value={chiefComplaints}
              onChange={(event) => setChiefComplaints(event.target.value)}
              disabled={locked}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              multiline
              rows={3}
              label="History"
              value={historyNotes}
              onChange={(event) => setHistoryNotes(event.target.value)}
              disabled={locked}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Examination Findings"
              value={examinationFindings}
              onChange={(event) => setExaminationFindings(event.target.value)}
              disabled={locked}
            />
          </Grid>
          <Grid item xs={12}>
            <Autocomplete
              multiple
              freeSolo
              options={[]}
              value={allergies}
              onChange={(_event, newValue) => setAllergies(newValue as string[])}
              disabled={locked}
              renderInput={(params) => <TextField {...params} label="Allergies (press enter to add)" />}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Referred To (Consultant)"
              value={referredToConsultantName}
              onChange={(event) => setReferredToConsultantName(event.target.value)}
              disabled={locked}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Referral Remark"
              value={referralRemark}
              onChange={(event) => setReferralRemark(event.target.value)}
              disabled={locked}
            />
          </Grid>
        </Grid>
        <Stack direction="row" justifyContent="flex-end" sx={{ mt: 2 }}>
          <Button variant="contained" disabled={locked || updateMutation.isPending} onClick={handleSave}>
            {updateMutation.isPending ? <CircularProgress size={20} /> : 'Save Clinical Notes'}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
