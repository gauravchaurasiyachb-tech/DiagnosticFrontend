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
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useToast } from '../../../../../shared/hooks/useToast';
import { useCreateReceipt, useCreateRefund, useDiscardReceipt, useReceipts, useRegistrationBalance } from '../../../hooks/useBilling';
import { paymentModeOptions } from '../../../constants/billingOptions';
import type { OpdRegistrationResponse } from '../../../types/registration.types';
import type { PaymentMode } from '../../../types/billing.types';

interface ReceiptsPanelProps {
  registration: OpdRegistrationResponse;
}

export default function ReceiptsPanel({ registration }: ReceiptsPanelProps) {
  const { showToast } = useToast();
  const { data: balance } = useRegistrationBalance(registration.id);
  const { data: receipts, isFetching } = useReceipts(registration.id);
  const receiptMutation = useCreateReceipt();
  const refundMutation = useCreateRefund();
  const discardMutation = useDiscardReceipt();

  const [dialogMode, setDialogMode] = useState<'receipt' | 'refund' | null>(null);
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('CASH');
  const [remark, setRemark] = useState('');

  const resetForm = () => {
    setDialogMode(null);
    setAmount('');
    setPaymentMode('CASH');
    setRemark('');
  };

  const handleSubmit = async () => {
    if (!amount) return;
    const payload = {
      siteId: registration.siteId,
      opdRegistrationId: registration.id,
      uhidId: registration.uhidId,
      amount: Number(amount),
      paymentMode,
      remark: remark || undefined,
    };
    try {
      if (dialogMode === 'receipt') {
        await receiptMutation.mutateAsync(payload);
        showToast('Receipt recorded', 'success');
      } else {
        await refundMutation.mutateAsync(payload);
        showToast('Refund recorded', 'success');
      }
      resetForm();
    } catch (err) {
      showToast((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Action failed', 'error');
    }
  };

  const handleDiscard = async (id: number) => {
    const reason = window.prompt('Reason for discarding this entry?');
    if (!reason) return;
    try {
      await discardMutation.mutateAsync({ id, reason });
      showToast('Entry discarded', 'success');
    } catch (err) {
      showToast((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Unable to discard', 'error');
    }
  };

  return (
    <Box>
      {balance && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={6} sm={3}>
            <Card variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
              <Typography variant="caption" color="text.secondary">Charges (Net)</Typography>
              <Typography variant="h6" fontWeight={700}>{balance.netChargeTotal.toFixed(2)}</Typography>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
              <Typography variant="caption" color="text.secondary">Receipts</Typography>
              <Typography variant="h6" fontWeight={700}>{balance.receiptTotal.toFixed(2)}</Typography>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
              <Typography variant="caption" color="text.secondary">Refunds</Typography>
              <Typography variant="h6" fontWeight={700}>{Math.abs(balance.refundTotal).toFixed(2)}</Typography>
            </Card>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Card variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: balance.balance > 0 ? '#fff3e0' : '#e8f5e9' }}>
              <Typography variant="caption" color="text.secondary">Balance Due</Typography>
              <Typography variant="h6" fontWeight={700}>{balance.balance.toFixed(2)}</Typography>
            </Card>
          </Grid>
        </Grid>
      )}

      <Stack direction="row" spacing={2} justifyContent="flex-end" sx={{ mb: 2 }}>
        <Button variant="contained" onClick={() => setDialogMode('receipt')}>Collect Receipt</Button>
        <Button variant="outlined" color="warning" onClick={() => setDialogMode('refund')}>Issue Refund</Button>
      </Stack>

      {isFetching && <CircularProgress size={20} />}

      <Card variant="outlined" sx={{ borderRadius: 2 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Receipt No.</TableCell>
              <TableCell>Type</TableCell>
              <TableCell align="right">Amount</TableCell>
              <TableCell>Mode</TableCell>
              <TableCell>Remark</TableCell>
              <TableCell>Status</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {receipts?.map((receipt) => (
              <TableRow key={receipt.id} hover>
                <TableCell>{receipt.receiptNumber}</TableCell>
                <TableCell>
                  <Chip size="small" label={receipt.receiptType} color={receipt.receiptType === 'REFUND' ? 'warning' : 'primary'} />
                </TableCell>
                <TableCell align="right">{receipt.amount.toFixed(2)}</TableCell>
                <TableCell>{receipt.paymentMode}</TableCell>
                <TableCell>{receipt.remark || '—'}</TableCell>
                <TableCell>
                  {receipt.isCancelled ? <Chip size="small" color="error" label="Discarded" /> : <Chip size="small" color="success" label="Active" />}
                </TableCell>
                <TableCell>
                  {!receipt.isCancelled && (
                    <Button size="small" color="error" onClick={() => handleDiscard(receipt.id)}>Discard</Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {receipts?.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} align="center">
                  <Typography variant="body2" color="text.secondary">No receipts or refunds yet</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={!!dialogMode} onClose={resetForm} maxWidth="xs" fullWidth>
        <DialogTitle>{dialogMode === 'receipt' ? 'Collect Receipt' : 'Issue Refund'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12}>
              <TextField fullWidth type="number" label="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth select label="Payment Mode" value={paymentMode} onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}>
                {paymentModeOptions.map((option) => (
                  <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Remark" value={remark} onChange={(e) => setRemark(e.target.value)} />
            </Grid>
            {(receiptMutation.isError || refundMutation.isError) && (
              <Grid item xs={12}>
                <Alert severity="error">Action failed — check the amount against the current balance.</Alert>
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={resetForm}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!amount || receiptMutation.isPending || refundMutation.isPending}
            onClick={handleSubmit}
          >
            {receiptMutation.isPending || refundMutation.isPending ? <CircularProgress size={20} /> : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
