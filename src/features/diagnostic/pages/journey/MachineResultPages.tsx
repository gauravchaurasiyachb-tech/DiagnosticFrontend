// Machine Results.
import { useState } from 'react';
import { Button, Chip, Paper, Stack, TextField } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { diagnosticJourneyService } from '../../services/diagnosticJourneyService';
import { btn, card, text, message, Page, Grid } from '../../components/labUi';

export function MachineAcceptPage() {
  const queryClient = useQueryClient();
  const inbox = useQuery({ queryKey: ['machineInbox'], queryFn: () => diagnosticJourneyService.inbox() });
  const [form, setForm] = useState({ analyzer: '', sampleNumber: '', parameterName: '', value: '', unit: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const finish = (note: string) => { setError(''); setDone(note); queryClient.invalidateQueries({ queryKey: ['machineInbox'] }); };
  const receive = useMutation({
    mutationFn: () => diagnosticJourneyService.machine(form),
    onSuccess: () => finish('Value received. Accept it or ignore it.'),
    onError: (err: unknown) => setError(message(err, 'Could not receive the machine value')),
  });
  const decide = useMutation({
    mutationFn: ({ id, accept }: { id: number; accept: boolean }) => accept ? diagnosticJourneyService.accept(id) : diagnosticJourneyService.ignore(id),
    onSuccess: () => finish('Updated.'),
    onError: (err: unknown) => setError(message(err, 'Could not update the machine value')),
  });
  const rows = inbox.data ?? [];
  return (
    <Page title="Machine Results" subtitle="Accept or ignore values sent by the analyzer" badge={`${rows.filter((row) => row.status === 'RECEIVED').length} waiting`}
      error={error || (inbox.isError ? message(inbox.error, 'Could not load values') : '')} done={done} onDone={() => setDone('')}>
      <Paper elevation={0} sx={{ ...card, p: 2, mb: 2.5 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
          {([['analyzer', 'Analyzer'], ['sampleNumber', 'Sample number'], ['parameterName', 'Sub-test'], ['value', 'Value'], ['unit', 'Unit']] as const).map(([key, label]) => (
            <TextField {...text} key={key} label={label} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
          ))}
          <Button variant="contained" sx={btn} disabled={receive.isPending} onClick={() => receive.mutate()}>Receive</Button>
        </Stack>
      </Paper>
      <Grid rows={rows} loading={inbox.isLoading} heads={['Order #', 'Sample', 'Analyzer', 'Sub-test', 'Value', 'Status / Action']}
        words={(row) => [row.orderNumber, row.sampleNumber, row.analyzer, row.parameterName]}
        cells={(row) => [row.orderNumber, row.sampleNumber, row.analyzer, row.parameterName, <b>{row.value}</b>,
          row.status === 'RECEIVED'
            ? <Stack direction="row" spacing={1}><Button size="small" variant="contained" sx={btn} disabled={decide.isPending} onClick={() => decide.mutate({ id: row.id, accept: true })}>Accept</Button><Button size="small" color="error" sx={btn} disabled={decide.isPending} onClick={() => decide.mutate({ id: row.id, accept: false })}>Ignore</Button></Stack>
            : <Chip size="small" label={row.status} />]} />
    </Page>
  );
}