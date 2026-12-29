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
import AccountBalanceWalletRoundedIcon from '@mui/icons-material/AccountBalanceWalletRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import { useAppContextStore } from '../../../context/store/appContextStore';
import { useToast } from '../../../../shared/hooks/useToast';
import { useCreateAdvanceCard, useDepositAdvance, usePatientAdvances, useRefundAdvance } from '../../hooks/useAdvance';
import { paymentModeOptions } from '../../constants/billingOptions';
import type { PaymentMode } from '../../types/billing.types';

export default function AdvancePage() {
  const { uhidId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const selectedSite = useAppContextStore((state) => state.selectedSite);
  const siteId = selectedSite?.id ?? '';
  const resolvedUhidId = uhidId ? Number(uhidId) : undefined;

  const { data: cards, isFetching } = usePatientAdvances(resolvedUhidId);
  const createCardMutation = useCreateAdvanceCard();
  const depositMutation = useDepositAdvance();
  const refundMutation = useRefundAdvance();

  const [newCardNumber, setNewCardNumber] = useState('');
  const [transactionCardId, setTransactionCardId] = useState<number | null>(null);
  const [transactionMode, setTransactionMode] = useState<'deposit' | 'refund'>('deposit');
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('CASH');
  const [remark, setRemark] = useState('');

  const handleCreateCard = async () => {
    if (!resolvedUhidId || !newCardNumber) return;
    try {
      await createCardMutation.mutateAsync({ siteId, uhidId: resolvedUhidId, cardNumber: newCardNumber });
      setNewCardNumber('');
      showToast('Advance card created', 'success');
    } catch {
      showToast('Unable to create card — number may already be in use', 'error');
    }
  };

  const resetTransactionForm = () => {
    setTransactionCardId(null);
    setAmount('');
    setPaymentMode('CASH');
    setRemark('');
  };

  const handleTransaction = async () => {
    if (!transactionCardId || !amount) return;
    try {
      if (transactionMode === 'deposit') {
        await depositMutation.mutateAsync({ cardId: transactionCardId, data: { amount: Number(amount), paymentMode, remark: remark || undefined } });
        showToast('Deposit recorded', 'success');
      } else {
        await refundMutation.mutateAsync({ cardId: transactionCardId, data: { amount: Number(amount), paymentMode, remark: remark || undefined } });
        showToast('Refund recorded', 'success');
      }
      resetTransactionForm();
    } catch (err) {
      showToast((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Action failed', 'error');
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Button startIcon={<ArrowBackRoundedIcon />} size="small" onClick={() => navigate('/opd/billing')} sx={{ mb: 1 }}>
        Back
      </Button>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1 }}>
        <AccountBalanceWalletRoundedIcon sx={{ color: '#2f80ff' }} />
        <Typography variant="h4" fontWeight={700}>
          Patient Advance
        </Typography>
      </Stack>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Collect upfront deposits ahead of treatment and refund unused balances.
      </Typography>

      <Card variant="outlined" sx={{ borderRadius: 2, mb: 3 }}>
        <CardContent>
          <Typography variant="subtitle1" fontWeight={700} gutterBottom>
            Issue New Advance Card
          </Typography>
          <Stack direction="row" spacing={2}>
            <TextField label="Card Number" value={newCardNumber} onChange={(e) => setNewCardNumber(e.target.value)} />
            <Button variant="contained" disabled={!newCardNumber || createCardMutation.isPending} onClick={handleCreateCard}>
              {createCardMutation.isPending ? <CircularProgress size={20} /> : 'Create Card'}
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {isFetching && <CircularProgress size={20} />}

      <Stack spacing={2}>
        {cards?.map((card) => (
          <Card key={card.id} variant="outlined" sx={{ borderRadius: 2 }}>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="subtitle1" fontWeight={700}>Card: {card.cardNumber}</Typography>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="h6" fontWeight={700}>Balance: {card.balance.toFixed(2)}</Typography>
                  <Button size="small" variant="outlined" onClick={() => { setTransactionCardId(card.id); setTransactionMode('deposit'); }}>
                    Deposit
                  </Button>
                  <Button size="small" variant="outlined" color="warning" onClick={() => { setTransactionCardId(card.id); setTransactionMode('refund'); }}>
                    Refund
                  </Button>
                </Stack>
              </Stack>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Voucher</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell align="right">Amount</TableCell>
                    <TableCell>Mode</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {card.transactions.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell>{t.voucherNumber}</TableCell>
                      <TableCell><Chip size="small" label={t.transactionType} color={t.transactionType === 'REFUND' ? 'warning' : 'primary'} /></TableCell>
                      <TableCell align="right">{t.amount.toFixed(2)}</TableCell>
                      <TableCell>{t.paymentMode}</TableCell>
                      <TableCell>{t.isCancelled ? 'Discarded' : 'Active'}</TableCell>
                    </TableRow>
                  ))}
                  {card.transactions.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} align="center">
                        <Typography variant="body2" color="text.secondary">No transactions yet</Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ))}
        {cards?.length === 0 && <Alert severity="info">No advance cards issued for this patient yet.</Alert>}
      </Stack>

      <Dialog open={!!transactionCardId} onClose={resetTransactionForm} maxWidth="xs" fullWidth>
        <DialogTitle>{transactionMode === 'deposit' ? 'Deposit' : 'Refund'}</DialogTitle>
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
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={resetTransactionForm}>Cancel</Button>
          <Button variant="contained" disabled={!amount || depositMutation.isPending || refundMutation.isPending} onClick={handleTransaction}>
            {depositMutation.isPending || refundMutation.isPending ? <CircularProgress size={20} /> : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
