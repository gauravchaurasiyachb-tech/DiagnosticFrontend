import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Alert, Box, Chip, CircularProgress, Stack, Tab, Tabs, Typography } from '@mui/material';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import { useOpdRegistration } from '../../hooks/useOpdRegistration';
import ChargesPanel from './components/ChargesPanel';
import ReceiptsPanel from './components/ReceiptsPanel';

export default function BillingWorkspace() {
  const { opdRegistrationId } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(0);

  const regId = opdRegistrationId ? Number(opdRegistrationId) : undefined;
  const { data: registration, isLoading } = useOpdRegistration(regId);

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
        <ReceiptLongRoundedIcon sx={{ color: '#2f80ff' }} />
        <Typography variant="h4" fontWeight={700}>
          OPD Billing
        </Typography>
        <Chip size="small" label={registration.registrationNumber} />
      </Stack>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
        {registration.patientName} &middot; {registration.organizationName}
      </Typography>

      <Tabs value={activeTab} onChange={(_e, v) => setActiveTab(v)} sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Tab label="Service Charges" />
        <Tab label="Receipts & Refunds" />
      </Tabs>

      {activeTab === 0 && <ChargesPanel registration={registration} />}
      {activeTab === 1 && <ReceiptsPanel registration={registration} />}

      <Stack direction="row" sx={{ mt: 3 }}>
        <Chip label="Back to Billing Search" onClick={() => navigate('/opd/billing')} variant="outlined" clickable />
      </Stack>
    </Box>
  );
}
