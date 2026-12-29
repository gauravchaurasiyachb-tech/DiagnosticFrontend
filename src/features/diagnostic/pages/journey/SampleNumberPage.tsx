import { useState } from 'react';
import { Alert, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { labOrderService } from '../../services/labOrderService';
import { diagnosticJourneyService } from '../../services/diagnosticJourneyService';
import type { LabOrder } from '../../types/lab.types';
import { COLORS } from '../../components/pageTheme';
import { btn, card, text, message, Page, Grid, orderHeads, orderWords, orderCells } from '../../components/labUi';

export default function SampleNumberPage() {
  const queryClient = useQueryClient();
  const [order, setOrder] = useState<LabOrder | null>(null);
  const [value, setValue] = useState('');
  const [done, setDone] = useState('');
  const orders = useQuery<LabOrder[]>({ queryKey: ['labOrders', 'bench', 'all'], queryFn: () => labOrderService.getAll() });
  const rows = (orders.data ?? []).filter((item) => item.status === 'COLLECTED' || item.status === 'PROCESSING');
  const action = useMutation({
    mutationFn: () => diagnosticJourneyService.group(order!.orderNumber, value.trim()),
    onSuccess: () => {
      setDone(`Sample number ${value.trim()} saved for ${order!.orderNumber}.`);
      setOrder(null);
      queryClient.invalidateQueries({ queryKey: ['labOrders'] });
    },
  });
  const open = (item: LabOrder) => { action.reset(); setValue(''); setOrder(item); };
  return (
    <Page title="Sample Number" subtitle="Tubes from one draw share one sample number" badge={`${rows.length} orders`}
      error={orders.isError ? message(orders.error, 'Could not load orders') : ''} done={done} onDone={() => setDone('')}>
      <Grid rows={rows} loading={orders.isLoading} heads={orderHeads} words={orderWords} cells={(item) => orderCells(item, 'Set number', () => open(item))} onEnter={open} />
      <Dialog open={!!order} onClose={() => setOrder(null)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ fontWeight: 800, color: COLORS.navy }}>{order?.orderNumber} - {order?.patientName}</DialogTitle>
        <DialogContent>
          <Stack spacing={1} sx={{ pt: 1 }}>
            {action.isError && <Alert severity="error">{message(action.error, 'Could not save')}</Alert>}
            {order?.tests.map((test) => (
              <Stack key={test.id} direction="row" justifyContent="space-between" sx={{ ...card, p: 1.2 }}>
                <Typography color={COLORS.text}>{test.testName}</Typography><Chip size="small" label={test.sampleType} />
              </Stack>
            ))}
            <TextField {...text} autoFocus label="Sample number" value={value} onChange={(event) => setValue(event.target.value)} />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button sx={btn} onClick={() => setOrder(null)}>Cancel</Button>
          <Button variant="contained" sx={btn} disabled={action.isPending || !value.trim()} onClick={() => action.mutate()}>Save sample number</Button>
        </DialogActions>
      </Dialog>
    </Page>
  );
}