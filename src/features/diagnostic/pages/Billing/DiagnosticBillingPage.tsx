import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Box, Button, Chip, Dialog, DialogContent, GlobalStyles, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PrintIcon from '@mui/icons-material/Print';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { diagnosticBillingService, type DiagnosticBill, type DiagnosticBillingEntry, type PaymentMode } from '../../services/diagnosticBillingService';
import { labOrderService } from '../../services/labOrderService';
import type { LabOrder } from '../../types/lab.types';
import { actionSx, btn, text, message, Page, Grid, ViewTabs } from '../../components/labUi';

const HOSPITAL = 'Rishi Ai Tech Demonstration Hospital';
const ADDRESS = '27/7 Kanpur Nagar 209203 · 8081476321 · RishiAitech@gmail.com';
const money = (value: number) => `₹${Number(value || 0).toFixed(2)}`;
type Row = LabOrder & { bill?: DiagnosticBill };

function Receipt({ bill, order, entry }: { bill: DiagnosticBill; order: LabOrder; entry: DiagnosticBillingEntry }) {
  const line = (label: string, value: string) => <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}><span>{label}</span><b>{value}</b></div>;
  return (
    <div style={{ color: '#000', fontFamily: 'Arial, sans-serif', fontSize: '11pt' }}>
      <div style={{ textAlign: 'center', borderBottom: '2px solid #000', paddingBottom: 8 }}><b style={{ fontSize: '16pt' }}>{HOSPITAL}</b><div style={{ fontSize: '9pt' }}>{ADDRESS}</div></div>
      <h3 style={{ textAlign: 'center', margin: '10px 0' }}>PAYMENT RECEIPT</h3>
      {line('Receipt No.', entry.referenceNumber || String(entry.id))}
      {line('Date', new Date(entry.createdAt).toLocaleString('en-IN'))}
      {line('Patient', `${bill.patientName || '-'} (${bill.patientUhid})`)}
      {line('Order No.', bill.orderNumber)}
      <div style={{ borderTop: '1px solid #000', borderBottom: '1px solid #000', margin: '8px 0', padding: '6px 0' }}>{order.tests.map((test) => <div key={test.id}>{test.testName}</div>)}</div>
      {line('Total', money(bill.totalAmount))}
      {line('Discount', money(bill.discountAmount))}
      {line('Total received', money(bill.receiptAmount))}
      {line('Refunded', money(bill.refundAmount))}
      {line('Balance', money(bill.balance))}
      {line(`This receipt (${entry.paymentMode || '-'})`, money(entry.amount))}
      <div style={{ textAlign: 'right', marginTop: 48 }}>Authorised Signatory</div>
    </div>
  );
}

function BillPopup({ order, bill, onClose }: { order: LabOrder; bill: DiagnosticBill; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [mode, setMode] = useState<PaymentMode>('CASH');
  const [picked, setPicked] = useState<number | null>(null);
  const receipts = bill.entries.filter((entry) => entry.entryType === 'RECEIPT');
  const entry = receipts.find((item) => item.id === picked) ?? receipts[receipts.length - 1];
  const closed = bill.status === 'CANCELLED' || bill.status === 'APPROVED';

  const apply = useMutation({
    mutationFn: (action: 'discount' | 'receipt' | 'refund' | 'cancel') => {
      if (action === 'cancel') return diagnosticBillingService.cancel(bill.orderNumber, reason.trim());
      const parsed = Number(amount);
      if (!amount.trim() || Number.isNaN(parsed) || parsed <= 0) throw new Error('Enter an amount greater than zero.');
      if (action !== 'receipt' && !reason.trim()) throw new Error('A reason is required.');
      if (action === 'discount') return diagnosticBillingService.discount(bill.orderNumber, parsed, reason.trim());
      if (action === 'receipt') return diagnosticBillingService.receipt(bill.orderNumber, parsed, mode, reason.trim() || undefined);
      return diagnosticBillingService.refund(bill.orderNumber, parsed, mode, reason.trim());
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['diagnosticBill', data.orderNumber], data);
      queryClient.invalidateQueries({ queryKey: ['labOrders'] });
      setAmount('');
      setReason('');
      setPicked(null);
    },
  });

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: '10px', overflow: 'hidden' } }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 3, py: 2, color: '#fff', bgcolor: '#17325C' }}>
        <Box><Typography fontSize={20} fontWeight={800}>{bill.patientName || 'Patient'}</Typography><Typography fontSize={12}>{bill.patientUhid} · {bill.orderNumber} · {bill.status}</Typography></Box>
        <IconButton aria-label="Close" onClick={onClose} sx={{ color: '#fff' }}><CloseIcon /></IconButton>
      </Stack>
      <DialogContent sx={{ bgcolor: '#F5F8FD', pt: '20px !important' }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <Stack spacing={1.5} sx={{ flex: 1 }}>
            <TextField {...text} label="Amount" type="number" value={amount} onChange={(event) => setAmount(event.target.value)} />
            <TextField {...text} select label="Payment mode" value={mode} onChange={(event) => setMode(event.target.value as PaymentMode)}>
              {['CASH', 'CARD', 'INSURANCE'].map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
            </TextField>
            <TextField {...text} label="Reason" helperText="Required for discount and refund" value={reason} onChange={(event) => setReason(event.target.value)} />
            {apply.isError && <Typography color="error" variant="body2">{message(apply.error, 'Billing action failed.')}</Typography>}
            <Button variant="contained" sx={btn} disabled={closed || apply.isPending} onClick={() => apply.mutate('receipt')}>Receive payment</Button>
            <Stack direction="row" spacing={1}>
              <Button fullWidth variant="outlined" sx={btn} disabled={closed || apply.isPending} onClick={() => apply.mutate('discount')}>Discount</Button>
              <Button fullWidth variant="outlined" color="warning" sx={btn} disabled={bill.status === 'CANCELLED' || apply.isPending} onClick={() => apply.mutate('refund')}>Refund</Button>
              <Button fullWidth variant="outlined" color="error" sx={btn} disabled={closed || apply.isPending} onClick={() => window.confirm('Cancel this order?') && apply.mutate('cancel')}>Cancel order</Button>
            </Stack>
            {bill.entries.map((item) => (
              <Stack key={item.id} direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 1, bgcolor: '#fff', borderRadius: '8px' }}>
                <Typography fontSize={13}><b>{item.entryType}</b> {item.referenceNumber} · {money(item.amount)} {item.reason || item.paymentMode}</Typography>
                {item.entryType === 'RECEIPT' && <Button size="small" sx={actionSx} onClick={() => setPicked(item.id)}>View</Button>}
              </Stack>
            ))}
          </Stack>
          <Box sx={{ flex: 1, p: 2, bgcolor: '#fff', borderRadius: '8px' }}>
            {entry ? <>
              <Receipt bill={bill} order={order} entry={entry} />
              <Button fullWidth variant="contained" sx={{ ...btn, mt: 2 }} startIcon={<PrintIcon />} onClick={() => window.print()}>Print receipt</Button>
            </> : <Typography variant="body2">No receipt yet. Receive a payment to generate one.</Typography>}
          </Box>
        </Stack>
      </DialogContent>
      {entry && createPortal(<div className="receipt-print"><Receipt bill={bill} order={order} entry={entry} /></div>, document.body)}
      <GlobalStyles styles={{
        '.receipt-print': { display: 'none' },
        '@media print': { '@page': { size: 'A5', margin: '10mm' }, 'body > *:not(.receipt-print)': { display: 'none !important' }, '.receipt-print': { display: 'block' } },
      }} />
    </Dialog>
  );
}

export default function DiagnosticBillingPage() {
  const [view, setView] = useState<'ALL' | 'DUE' | 'PAID'>('ALL');
  const [openId, setOpenId] = useState<number | null>(null);
  const orders = useQuery<LabOrder[]>({ queryKey: ['labOrders'], queryFn: () => labOrderService.getAll() });
  // There is no "all bills" API, so each order's bill is loaded separately.
  const bills = useQueries({ queries: (orders.data ?? []).map((order) => ({ queryKey: ['diagnosticBill', order.orderNumber], queryFn: () => diagnosticBillingService.getBill(order.orderNumber), staleTime: 60000 })) });
  const all: Row[] = (orders.data ?? []).map((order, index) => ({ ...order, bill: bills[index]?.data }));
  const rows = all.filter((row) => view === 'ALL' || (row.bill && row.bill.status !== 'CANCELLED' && (view === 'DUE' ? row.bill.balance > 0 : row.bill.balance <= 0)));
  const open = all.find((row) => row.id === openId);
  const failed = bills.filter((item) => item.isError).length;

  return (
    <Page title="Diagnostic Billing" subtitle="All patient bills and receipts" badge={`${rows.length} bills`} done="" onDone={() => {}}
      error={orders.isError ? message(orders.error, 'Could not load orders') : failed ? `${failed} bill(s) could not be loaded.` : ''}
      actions={<ViewTabs value={view} onChange={setView} options={[['ALL', 'All'], ['DUE', 'Due'], ['PAID', 'Paid']]} />}>
      <Grid key={view} rows={rows} loading={orders.isLoading} sizes={[10, 25, 50]} searchLabel="Search patient, UHID, order number..."
        heads={['Order', 'Patient', 'Total', 'Received', 'Balance', 'Status', 'Action']}
        words={(row) => [row.orderNumber, row.patientName, row.patientUhid]}
        cells={(row) => [
          <b>{row.orderNumber}</b>,
          <>{row.patientName}<Typography variant="caption" display="block">{row.patientUhid}</Typography></>,
          row.bill ? money(row.bill.totalAmount) : '…',
          row.bill ? money(row.bill.receiptAmount) : '…',
          row.bill ? <b>{money(row.bill.balance)}</b> : '…',
          row.bill ? <Chip size="small" label={row.bill.status === 'CANCELLED' ? 'Cancelled' : row.bill.balance > 0 ? 'Due' : 'Paid'} color={row.bill.status === 'CANCELLED' ? 'default' : row.bill.balance > 0 ? 'warning' : 'success'} /> : '-',
          <Button size="small" sx={actionSx} disabled={!row.bill} onClick={() => setOpenId(row.id)}>Bill / Receipt</Button>,
        ]} />
      {open?.bill && <BillPopup key={open.id} order={open} bill={open.bill} onClose={() => setOpenId(null)} />}
    </Page>
  );
}