import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Box, Card, CardContent, Chip, CircularProgress, Stack, TextField, Typography, Button } from '@mui/material';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import { useAppContextStore } from '../../../context/store/appContextStore';
import { useUhidSearch } from '../../hooks/useUhid';
import { useOpdRegistrationSearch } from '../../hooks/useOpdRegistration';
import PatientIdentityCard from '../Registration/components/PatientIdentityCard';
import type { UhidResponse } from '../../types/registration.types';

export default function BillingHub() {
  const navigate = useNavigate();
  const selectedSite = useAppContextStore((state) => state.selectedSite);
  const siteId = selectedSite?.id ?? '';

  const [query, setQuery] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<UhidResponse | null>(null);

  const { data: searchResults, isFetching: isSearchingPatients } = useUhidSearch(siteId, query);
  const { data: visits, isFetching: isLoadingVisits } = useOpdRegistrationSearch({
    siteId,
    uhidId: selectedPatient?.id,
  });

  return (
    <Box sx={{ p: 3 }}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1 }}>
        <ReceiptLongRoundedIcon sx={{ color: '#2f80ff' }} />
        <Typography variant="h4" fontWeight={700}>
          OPD Billing
        </Typography>
      </Stack>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Search for a patient to manage charges, discounts, receipts, and refunds for a visit.
      </Typography>

      {!selectedSite && <Alert severity="warning">Select a site to continue.</Alert>}

      {!selectedPatient && (
        <>
          <TextField
            fullWidth
            placeholder="Search patient by name, mobile, or UHID"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            sx={{ mb: 2, maxWidth: 480 }}
          />
          {isSearchingPatients && <CircularProgress size={20} />}
          <Stack spacing={1.5}>
            {searchResults?.content.map((patient) => (
              <PatientIdentityCard key={patient.id} patient={patient} onClick={() => setSelectedPatient(patient)} />
            ))}
          </Stack>
        </>
      )}

      {selectedPatient && (
        <>
          <PatientIdentityCard patient={selectedPatient} onClick={() => setSelectedPatient(null)} />
          <Stack direction="row" spacing={2} sx={{ mt: 2, mb: 1 }}>
            <Button variant="outlined" onClick={() => navigate(`/opd/billing/estimate/${selectedPatient.id}`)}>
              Estimates
            </Button>
            <Button variant="outlined" onClick={() => navigate(`/opd/billing/advance/${selectedPatient.id}`)}>
              Patient Advance
            </Button>
          </Stack>
          <Typography variant="subtitle1" fontWeight={700} sx={{ mt: 2, mb: 1 }}>
            OPD Visits for {selectedPatient.fullName}
          </Typography>
          {isLoadingVisits && <CircularProgress size={20} />}
          <Stack spacing={1.5}>
            {visits?.content.map((visit) => (
              <Card
                key={visit.id}
                variant="outlined"
                sx={{ borderRadius: 2, cursor: 'pointer', '&:hover': { borderColor: '#2f80ff' } }}
                onClick={() => navigate(`/opd/billing/${visit.id}`)}
              >
                <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography variant="subtitle2" fontWeight={700}>{visit.registrationNumber}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {new Date(visit.registrationDateTime).toLocaleString()} &middot; Net: {visit.netAmount?.toFixed(2)}
                    </Typography>
                  </Box>
                  <Chip size="small" label={visit.registrationCategory} />
                </CardContent>
              </Card>
            ))}
            {visits?.content.length === 0 && (
              <Typography variant="body2" color="text.secondary">No OPD visits found for this patient.</Typography>
            )}
          </Stack>
        </>
      )}
    </Box>
  );
}
