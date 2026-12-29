import { Avatar, Box, Button, Card, CardContent, Chip, CircularProgress, Stack, Typography } from '@mui/material';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import type { ConsultationResponse } from '../../../types/consultation.types';

interface PatientBannerProps {
  consultation: ConsultationResponse;
  canApprove: boolean;
  onToggleApproval: () => void;
  isSubmitting: boolean;
}

export default function PatientBanner({ consultation, canApprove, onToggleApproval, isSubmitting }: PatientBannerProps) {
  const isApproved = consultation.approvalStatus === 'APPROVED';

  return (
    <Card variant="outlined" sx={{ borderRadius: 2, mb: 3 }}>
      <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        <Avatar sx={{ bgcolor: '#2f80ff', width: 56, height: 56 }}>
          <PersonRoundedIcon />
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 200 }}>
          <Typography variant="h6" fontWeight={700}>
            {consultation.patientName || 'Patient'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            UHID: {consultation.uhidNumber} &middot; Consultant: {consultation.consultantName} &middot;{' '}
            {new Date(consultation.consultationDateTime).toLocaleString()}
          </Typography>
          {consultation.allergies?.length > 0 && (
            <Stack direction="row" spacing={0.5} sx={{ mt: 0.5 }}>
              {consultation.allergies.map((allergy) => (
                <Chip key={allergy} size="small" color="error" variant="outlined" label={allergy} />
              ))}
            </Stack>
          )}
        </Box>
        <Chip
          icon={isApproved ? <LockRoundedIcon /> : undefined}
          label={isApproved ? 'Approved & Locked' : 'Draft'}
          color={isApproved ? 'success' : 'warning'}
        />
        {canApprove && (
          <Button
            variant={isApproved ? 'outlined' : 'contained'}
            color={isApproved ? 'error' : 'success'}
            onClick={onToggleApproval}
            disabled={isSubmitting}
          >
            {isSubmitting ? <CircularProgress size={20} /> : isApproved ? 'Revoke Approval' : 'Approve Consultation'}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
