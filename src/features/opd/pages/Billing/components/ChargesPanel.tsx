import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import { useToast } from '../../../../../shared/hooks/useToast';
import {
  useAddDiscount,
  useCancelServiceCharge,
  useCreateServiceCharge,
  useServiceCharges,
} from '../../../hooks/useBilling';
import type { OpdRegistrationResponse } from '../../../types/registration.types';
import type { ServiceChargeResponse } from '../../../types/billing.types';

interface ChargesPanelProps {
  registration: OpdRegistrationResponse;
}

export default function ChargesPanel({ registration }: ChargesPanelProps) {
  const { showToast } = useToast();
  const { data: charges, isFetching } = useServiceCharges(registration.id);
  const createMutation = useCreateServiceCharge();
  const discountMutation = useAddDiscount();
  const cancelMutation = useCancelServiceCharge();

  const [addOpen, setAddOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [consultantName, setConsultantName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [rate, setRate] = useState('');

  const [discountTarget, setDiscountTarget] = useState<ServiceChargeResponse | null>(null);
  const [discountPercent, setDiscountPercent] = useState('');
  const [discountAmount, setDiscountAmount] = useState('');
  const [discountReason, setDiscountReason] = useState('');
  const [discountGivenBy, setDiscountGivenBy] = useState('');

  const handleAddCharge = async () => {
    if (!description || !rate) return;
    try {
      await createMutation.mutateAsync({
        siteId: registration.siteId,
        opdRegistrationId: registration.id,
        uhidId: registration.uhidId,
        description,
        consultantName: consultantName || undefined,
        quantity: Number(quantity),
        rate: Number(rate),
      });
      setAddOpen(false);
      setDescription('');
      setConsultantName('');
      setQuantity('1');
      setRate('');
      showToast('Service charge added', 'success');
    } catch {
      showToast('Unable to add charge', 'error');
    }
  };

  const handleApplyDiscount = async () => {
    if (!discountTarget || !discountReason || !discountGivenBy) return;
    try {
      await discountMutation.mutateAsync({
        chargeId: discountTarget.id,
        data: {
          discountPercent: discountPercent ? Number(discountPercent) : undefined,
          discountAmount: discountAmount ? Number(discountAmount) : undefined,
          discountReason,
          discountGivenBy,
        },
      });
      setDiscountTarget(null);
      setDiscountPercent('');
      setDiscountAmount('');
      setDiscountReason('');
      setDiscountGivenBy('');
      showToast('Discount applied', 'success');
    } catch (err) {
      showToast((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Unable to apply discount', 'error');
    }
  };

  const handleCancelCharge = async (charge: ServiceChargeResponse) => {
    const reason = window.prompt('Reason for cancelling this service line?');
    if (!reason) return;
    try {
      await cancelMutation.mutateAsync({ chargeId: charge.id, reason });
      showToast('Service line cancelled', 'success');
    } catch {
      showToast('Unable to cancel charge', 'error');
    }
  };

  return (
    <Box>
      <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>
        <Button startIcon={<AddRoundedIcon />} variant="contained" onClick={() => setAddOpen(true)}>
          Add Service Charge
        </Button>
      </Stack>

      {isFetching && <CircularProgress size={20} />}

      <Card variant="outlined" sx={{ borderRadius: 2 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Description</TableCell>
              <TableCell>Consultant</TableCell>
              <TableCell align="right">Qty</TableCell>
              <TableCell align="right">Rate</TableCell>
              <TableCell align="right">Gross</TableCell>
              <TableCell align="right">Discount</TableCell>
              <TableCell align="right">Net</TableCell>
              <TableCell>Status</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {charges?.map((charge) => (
              <TableRow key={charge.id} hover>
                <TableCell>{charge.description}</TableCell>
                <TableCell>{charge.consultantName || '—'}</TableCell>
                <TableCell align="right">{charge.quantity}</TableCell>
                <TableCell align="right">{charge.rate.toFixed(2)}</TableCell>
                <TableCell align="right">{charge.grossAmount.toFixed(2)}</TableCell>
                <TableCell align="right">{charge.discountTotal.toFixed(2)}</TableCell>
                <TableCell align="right">{charge.netAmount.toFixed(2)}</TableCell>
                <TableCell>
                  {charge.isCancelled ? <Chip size="small" color="error" label="Cancelled" /> : <Chip size="small" color="success" label="Active" />}
                </TableCell>
                <TableCell>
                  {!charge.isCancelled && (
                    <Stack direction="row" spacing={1}>
                      <Button size="small" onClick={() => setDiscountTarget(charge)}>Discount</Button>
                      <Button size="small" color="error" onClick={() => handleCancelCharge(charge)}>Cancel</Button>
                    </Stack>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {charges?.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} align="center">
                  <Typography variant="body2" color="text.secondary">No service charges yet</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add Service Charge</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12}>
              <TextField fullWidth label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Consultant" value={consultantName} onChange={(e) => setConsultantName(e.target.value)} />
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField fullWidth type="number" label="Quantity" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField fullWidth type="number" label="Rate" value={rate} onChange={(e) => setRate(e.target.value)} />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddOpen(false)}>Cancel</Button>
          <Button variant="contained" disabled={!description || !rate || createMutation.isPending} onClick={handleAddCharge}>
            {createMutation.isPending ? <CircularProgress size={20} /> : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!discountTarget} onClose={() => setDiscountTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Apply Discount — {discountTarget?.description}</DialogTitle>
        <DialogContent>
          <Alert severity="info" sx={{ mb: 2 }}>
            Provide either a discount percent or a flat amount, not both. Current net amount: {discountTarget?.netAmount.toFixed(2)}
          </Alert>
          <Grid container spacing={2}>
            <Grid item xs={6}>
              <TextField fullWidth type="number" label="Discount %" value={discountPercent} onChange={(e) => setDiscountPercent(e.target.value)} />
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth type="number" label="Discount Amount" value={discountAmount} onChange={(e) => setDiscountAmount(e.target.value)} />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Reason" required value={discountReason} onChange={(e) => setDiscountReason(e.target.value)} />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Given By" required value={discountGivenBy} onChange={(e) => setDiscountGivenBy(e.target.value)} />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDiscountTarget(null)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!discountReason || !discountGivenBy || discountMutation.isPending}
            onClick={handleApplyDiscount}
          >
            {discountMutation.isPending ? <CircularProgress size={20} /> : 'Apply Discount'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
