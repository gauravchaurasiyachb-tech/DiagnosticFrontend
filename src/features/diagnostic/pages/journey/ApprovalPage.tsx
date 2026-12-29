import { useState } from 'react';
import { Alert, Box, Button, Checkbox, Chip, FormControlLabel, Paper, Stack, TextField, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { labOrderService } from '../../services/labOrderService';
import { diagnosticJourneyService } from '../../services/diagnosticJourneyService';
import type { LabOrder } from '../../types/lab.types';
import { COLORS } from '../../components/pageTheme';
import { btn, ViewTabs, card, text, message, Page, Grid, orderHeads, orderWords, orderCells } from '../../components/labUi';

type Action = 'approve' | 'back' | 'handover';

export default function ApprovalPage() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<'PENDING' | 'APPROVED'>('PENDING');
  const [order, setOrder] = useState<LabOrder | null>(null);
  const [doctorInformed, setDoctorInformed] = useState(false);
  const [handedTo, setHandedTo] = useState('');
  const [done, setDone] = useState('');
  const orders = useQuery<LabOrder[]>({
    queryKey: ['labOrders', 'approval', view],
    queryFn: () => (view === 'PENDING' ? labOrderService.pendingApproval() : labOrderService.getAll({ status: 'APPROVED' })),
  });
  const rows = orders.data ?? [];

  const action = useMutation({
    mutationFn: async (type: Action) => {
      const number = order!.orderNumber;
      if (type === 'approve') await diagnosticJourneyService.approve(number, doctorInformed);
      else if (type === 'back') await diagnosticJourneyService.sendBack(number);
      else await diagnosticJourneyService.handover(number, handedTo.trim());
    },
    onSuccess: (_, type) => {
      const label = { approve: 'approved', back: 'sent back to the result desk', handover: 'report handed over' }[type];
      setDone(`${order!.orderNumber}: ${label}.`);
      setOrder(null);
      queryClient.invalidateQueries({ queryKey: ['labOrders'] });
      queryClient.invalidateQueries({ queryKey: ['pendingResults'] });
    },
  });

  const open = (item: LabOrder | null) => { action.reset(); setDoctorInformed(false); setHandedTo(''); setOrder(item); };

  return (
    <Page title="Report Approval" subtitle={order ? 'Check every result before approving' : 'Click a patient to review the report'} badge={`${rows.length} orders`}
      error={orders.isError ? message(orders.error, 'Could not load orders') : ''} done={done} onDone={() => setDone('')} actions={!order && <ViewTabs value={view} onChange={setView} options={[['PENDING', 'To Approve'], ['APPROVED', 'Approved - Hand over']]} />}>
      {!order ? (
        <>
          <Grid key={view} rows={rows} loading={orders.isLoading} heads={orderHeads} words={orderWords}
            cells={(item) => orderCells(item, view === 'PENDING' ? 'Review' : 'Hand over', () => open(item))} onRow={open} onEnter={open} />
        </>
      ) : (
        <Box>
          <Button sx={{ ...btn, mb: 1 }} onClick={() => open(null)}>Back to list</Button>
          <Paper elevation={0} sx={{ ...card, p: 2.5, mb: 2 }}>
            <Typography variant="h6" fontWeight={800} color={COLORS.navy}>{order.patientName}</Typography>
            <Typography variant="body2" color={COLORS.muted}>UHID: {order.patientUhid} · Order: {order.orderNumber} · Priority: {order.priority}</Typography>
          </Paper>

          {order.tests.map((test) => (
            <Paper key={test.id} elevation={0} sx={{ ...card, p: 2, mb: 1.5 }}>
              <Stack direction="row" justifyContent="space-between" mb={1}>
                <Typography fontWeight={800} color={COLORS.navy}>{test.testName}</Typography>
                {test.technician && <Chip size="small" label={`By ${test.technician}`} />}
              </Stack>
              {!test.results?.length && <Typography variant="body2" color={COLORS.muted}>No values available</Typography>}
              {test.results?.map((result) => (
                <Stack key={result.parameterName} direction="row" spacing={2} sx={{ py: 0.8, borderTop: `1px solid ${COLORS.border}` }}>
                  <Typography variant="body2" sx={{ flex: 2 }} color={COLORS.text}>{result.parameterName}</Typography>
                  <Typography variant="body2" sx={{ flex: 1 }} fontWeight={800} color={COLORS.navy}>{result.value} {result.unit}</Typography>
                  <Typography variant="body2" sx={{ flex: 1 }} color={COLORS.muted}>{result.referenceRange || '-'}</Typography>
                </Stack>
              ))}
            </Paper>
          ))}

          <Paper elevation={0} sx={{ ...card, p: 2 }}>
            {action.isError && <Alert severity="error" sx={{ mb: 2 }}>{message(action.error, 'Could not save')}</Alert>}
            {view === 'PENDING' ? (
              <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} spacing={1.5}>
                <FormControlLabel label="Doctor has been informed of the critical value" control={<Checkbox checked={doctorInformed} onChange={(event) => setDoctorInformed(event.target.checked)} />} />
                <Stack direction="row" spacing={1.5}>
                  <Button variant="outlined" color="error" sx={btn} disabled={action.isPending} onClick={() => action.mutate('back')}>Send back</Button>
                  <Button variant="contained" sx={btn} disabled={action.isPending} onClick={() => action.mutate('approve')}>Approve</Button>
                </Stack>
              </Stack>
            ) : (
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <TextField {...text} label="Handed to (patient / ward / doctor)" value={handedTo} onChange={(event) => setHandedTo(event.target.value)} />
                <Button variant="contained" sx={btn} disabled={action.isPending || !handedTo.trim()} onClick={() => action.mutate('handover')}>Hand over</Button>
              </Stack>
            )}
          </Paper>
        </Box>
      )}
    </Page>
  );
}