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
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded';
import RequestQuoteRoundedIcon from '@mui/icons-material/RequestQuoteRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import { useAppContextStore } from '../../../context/store/appContextStore';
import { useToast } from '../../../../shared/hooks/useToast';
import { useCreateEstimate, useEstimateSearch } from '../../hooks/useEstimate';
import { proposedTreatmentOptions } from '../../constants/billingOptions';
import type { EstimateLineDto, ProposedTreatment } from '../../types/billing.types';

const emptyLine: EstimateLineDto = { description: '', quantity: 1, rate: 0 };

export default function EstimatePage() {
  const { uhidId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const selectedSite = useAppContextStore((state) => state.selectedSite);
  const siteId = selectedSite?.id ?? '';
  const resolvedUhidId = uhidId ? Number(uhidId) : undefined;

  const { data: estimates, isFetching } = useEstimateSearch(siteId, resolvedUhidId);
  const createMutation = useCreateEstimate();

  const [organizationName, setOrganizationName] = useState('');
  const [consultantName, setConsultantName] = useState('');
  const [proposedTreatment, setProposedTreatment] = useState<ProposedTreatment>('CONSERVATIVE');
  const [diagnosis, setDiagnosis] = useState('');
  const [lines, setLines] = useState<EstimateLineDto[]>([{ ...emptyLine }]);

  const updateLine = (index: number, field: keyof EstimateLineDto, value: string | number) => {
    setLines((prev) => prev.map((line, i) => (i === index ? { ...line, [field]: value } : line)));
  };
  const addLine = () => setLines((prev) => [...prev, { ...emptyLine }]);
  const removeLine = (index: number) => setLines((prev) => prev.filter((_, i) => i !== index));

  const total = lines.reduce((sum, line) => sum + (line.quantity || 0) * (line.rate || 0), 0);

  const handleCreate = async () => {
    if (!resolvedUhidId || lines.some((line) => !line.description || !line.quantity || !line.rate)) {
      showToast('Fill in every line item before saving', 'error');
      return;
    }
    try {
      await createMutation.mutateAsync({
        siteId,
        uhidId: resolvedUhidId,
        organizationName: organizationName || undefined,
        consultantName: consultantName || undefined,
        proposedTreatment,
        diagnosis: diagnosis || undefined,
        lines,
      });
      showToast('Estimate created', 'success');
      setLines([{ ...emptyLine }]);
      setOrganizationName('');
      setConsultantName('');
      setDiagnosis('');
    } catch {
      showToast('Unable to create estimate', 'error');
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Button startIcon={<ArrowBackRoundedIcon />} size="small" onClick={() => navigate('/opd/billing')} sx={{ mb: 1 }}>
        Back
      </Button>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1 }}>
        <RequestQuoteRoundedIcon sx={{ color: '#2f80ff' }} />
        <Typography variant="h4" fontWeight={700}>
          Treatment Estimate
        </Typography>
      </Stack>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        A non-binding, itemized cost projection to discuss with the patient before treatment.
      </Typography>

      <Card variant="outlined" sx={{ borderRadius: 2, mb: 3 }}>
        <CardContent>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={4}>
              <TextField fullWidth label="Organization" value={organizationName} onChange={(e) => setOrganizationName(e.target.value)} />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField fullWidth label="Consultant" value={consultantName} onChange={(e) => setConsultantName(e.target.value)} />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                select
                label="Proposed Treatment"
                value={proposedTreatment}
                onChange={(e) => setProposedTreatment(e.target.value as ProposedTreatment)}
              >
                {proposedTreatmentOptions.map((option) => (
                  <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Diagnosis" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} />
            </Grid>
          </Grid>

          <Typography variant="subtitle2" fontWeight={700} sx={{ mt: 3, mb: 1 }}>
            Line Items
          </Typography>
          {lines.map((line, index) => (
            <Grid container spacing={1} key={index} sx={{ mb: 1 }} alignItems="center">
              <Grid item xs={12} sm={5}>
                <TextField fullWidth size="small" label="Description" value={line.description} onChange={(e) => updateLine(index, 'description', e.target.value)} />
              </Grid>
              <Grid item xs={4} sm={2}>
                <TextField fullWidth size="small" type="number" label="Qty" value={line.quantity} onChange={(e) => updateLine(index, 'quantity', Number(e.target.value))} />
              </Grid>
              <Grid item xs={4} sm={2}>
                <TextField fullWidth size="small" type="number" label="Rate" value={line.rate} onChange={(e) => updateLine(index, 'rate', Number(e.target.value))} />
              </Grid>
              <Grid item xs={3} sm={2}>
                <Typography variant="body2">{((line.quantity || 0) * (line.rate || 0)).toFixed(2)}</Typography>
              </Grid>
              <Grid item xs={1}>
                <IconButton size="small" onClick={() => removeLine(index)} disabled={lines.length === 1}>
                  <DeleteRoundedIcon fontSize="small" />
                </IconButton>
              </Grid>
            </Grid>
          ))}
          <Button startIcon={<AddRoundedIcon />} size="small" onClick={addLine}>Add Line</Button>

          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 3 }}>
            <Typography variant="h6" fontWeight={700}>Total: {total.toFixed(2)}</Typography>
            <Button variant="contained" disabled={createMutation.isPending} onClick={handleCreate}>
              {createMutation.isPending ? <CircularProgress size={20} /> : 'Save Estimate'}
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <Typography variant="subtitle1" fontWeight={700} gutterBottom>
        Estimate History
      </Typography>
      {isFetching && <CircularProgress size={20} />}
      <Stack spacing={1.5}>
        {estimates?.content.map((estimate) => (
          <Card key={estimate.id} variant="outlined" sx={{ borderRadius: 2 }}>
            <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="subtitle2" fontWeight={700}>{estimate.estimateNumber}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {new Date(estimate.createdAt).toLocaleString()} &middot; {estimate.lines.length} items
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} alignItems="center">
                {estimate.isCancelled && <Chip size="small" color="error" label="Discarded" />}
                <Typography variant="h6" fontWeight={700}>{estimate.grossAmount.toFixed(2)}</Typography>
              </Stack>
            </CardContent>
          </Card>
        ))}
        {estimates?.content.length === 0 && (
          <Alert severity="info">No estimates prepared yet for this patient.</Alert>
        )}
      </Stack>
    </Box>
  );
}
