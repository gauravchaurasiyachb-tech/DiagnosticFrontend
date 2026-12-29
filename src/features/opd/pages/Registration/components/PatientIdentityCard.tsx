import { Avatar, Box, Card, CardContent, Chip, Stack, Typography } from '@mui/material';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import type { UhidResponse } from '../../../types/registration.types';

const approvalColor: Record<UhidResponse['approvalStatus'], 'success' | 'warning' | 'error'> = {
  APPROVED: 'success',
  PENDING: 'warning',
  DECLINED: 'error',
};

interface PatientIdentityCardProps {
  patient: UhidResponse;
  onClick?: () => void;
}

export default function PatientIdentityCard({ patient, onClick }: PatientIdentityCardProps) {
  const age =
    patient.ageYears !== undefined && patient.ageYears !== null
      ? `${patient.ageYears}y ${patient.ageMonths ?? 0}m`
      : patient.dob
        ? new Date(patient.dob).toLocaleDateString()
        : '—';

  return (
    <Card
      variant="outlined"
      onClick={onClick}
      sx={{
        borderRadius: 2,
        cursor: onClick ? 'pointer' : 'default',
        '&:hover': onClick ? { borderColor: '#2f80ff', boxShadow: 1 } : undefined,
      }}
    >
      <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Avatar sx={{ bgcolor: '#2f80ff', width: 48, height: 48 }}>
          <PersonRoundedIcon />
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <Typography variant="subtitle1" fontWeight={700} noWrap>
              {patient.fullName}
            </Typography>
            <Chip size="small" label={patient.approvalStatus} color={approvalColor[patient.approvalStatus]} />
          </Stack>
          <Typography variant="body2" color="text.secondary">
            UHID: {patient.uhidNumber} &middot; {patient.gender} &middot; {age}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {patient.mobile}
            {patient.email ? ` · ${patient.email}` : ''}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
}
