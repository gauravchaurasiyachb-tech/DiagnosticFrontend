import { useState } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { labOrderService } from '../../services/labOrderService';
import { diagnosticJourneyService } from '../../services/diagnosticJourneyService';
import type { LabOrder } from '../../types/lab.types';
import { COLORS } from '../../components/pageTheme';
import { btn, ViewTabs, message, Page, Grid, orderHeads, orderWords, orderCells } from '../../components/labUi';

export default function LabAcknowledgePage() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<'COLLECTED' | 'PROCESSING'>('COLLECTED');
  const [order, setOrder] = useState<LabOrder | null>(null);
  const [done, setDone] = useState('');
  const acknowledged = view === 'PROCESSING';
  const orders = useQuery<LabOrder[]>({ queryKey: ['labOrders', 'ack', view], queryFn: () => labOrderService.getAll({ status: view }) });
  const rows = (orders.data ?? []).filter((item) => item.status === view);
  const action = useMutation({
    mutationFn: async (item: LabOrder) => {
      if (acknowledged) await labOrderService.updateStatus(item.id, 'COLLECTED');
      else await diagnosticJourneyService.receive(item.orderNumber);
    },
    onSuccess: (_, item) => {
      setDone(`${item.orderNumber}: all tests ${acknowledged ? 'de-acknowledged' : 'acknowledged'}.`);
      setOrder(null);
      queryClient.invalidateQueries({ queryKey: ['labOrders'] });
    },
  });
  const label = acknowledged ? 'De-acknowledge' : 'Acknowledge';
  const open = (item: LabOrder) => { action.reset(); setOrder(item); };
  return (
    <Page title="Lab Acknowledge" subtitle="Acknowledge collected samples in the lab" badge={`${rows.length} orders`}
      error={orders.isError ? message(orders.error, 'Could not load orders') : ''} done={done} onDone={() => setDone('')} actions={<ViewTabs value={view} onChange={setView} options={[['COLLECTED', 'To Acknowledge'], ['PROCESSING', 'Acknowledged']]} />}>
      <Grid key={view} rows={rows} loading={orders.isLoading} heads={orderHeads} words={orderWords} cells={(item) => orderCells(item, label, () => open(item))} onEnter={open} />
      <Dialog open={!!order} onClose={() => setOrder(null)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ fontWeight: 800, color: COLORS.navy }}>{label}: {order?.orderNumber}</DialogTitle>
        <DialogContent>
          {action.isError && <Alert severity="error" sx={{ mb: 2 }}>{message(action.error, 'Could not save')}</Alert>}
          {order?.tests.map((test) => <Typography key={test.id} color={COLORS.text}>{test.testName} ({test.sampleType})</Typography>)}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button sx={btn} onClick={() => setOrder(null)}>Cancel</Button>
          <Button variant="contained" color={acknowledged ? 'error' : 'primary'} sx={btn} disabled={action.isPending} onClick={() => order && action.mutate(order)}>{label} all tests</Button>
        </DialogActions>
      </Dialog>
    </Page>
  );
}