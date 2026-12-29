import { useState, type KeyboardEvent } from 'react';
import { Alert, Box, Button, Chip, CircularProgress, Collapse, LinearProgress, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { diagnosticTestService } from '../../services/diagnosticTestService';
import { diagnosticWorkbenchService } from '../../services/diagnosticWorkbenchService';
import { calculate, readSpec, type Spec } from '../../utils/valueSpec';
import { labOrderService } from '../../services/labOrderService';
import { diagnosticJourneyService, type SheetRow } from '../../services/diagnosticJourneyService';
import type { LabOrder } from '../../types/lab.types';
import { COLORS, inputSx } from '../../components/pageTheme';
import { btn, card, text, message, Page, Grid, orderHeads, orderWords, orderCells } from '../../components/labUi';

type Row = SheetRow & { value: string; spec?: Spec };

// Formula rows are calculated from the other values.
const solve = (rows: Row[]) => {
  const values = Object.fromEntries(rows.map((row) => [row.parameterName.toLowerCase(), row.value]));
  return rows.map((row) => {
    if (row.spec?.t !== 'FORMULA') return row;
    const value = calculate(row.spec.f ?? '', values);
    values[row.parameterName.toLowerCase()] = value;
    return { ...row, value };
  });
};
type Test = LabOrder['tests'][number];

const DONE = ['VALIDATED', 'APPROVED', 'RELEASED'];

// Flags only simple numeric ranges such as "12 - 16".
const outOfRange = (value: string, range?: string) => {
  const match = range?.match(/^\s*([\d.]+)\s*-\s*([\d.]+)/);
  const number = Number(value);
  return !!match && value.trim() !== '' && !Number.isNaN(number) && (number < Number(match[1]) || number > Number(match[2]));
};

// Enter moves to the next value box.
const nextValue = (event: KeyboardEvent<HTMLDivElement>) => {
  if (event.key !== 'Enter') return;
  const inputs = Array.from(document.querySelectorAll<HTMLInputElement>('input[data-value]'));
  const index = inputs.indexOf(event.target as HTMLInputElement);
  if (index >= 0) { event.preventDefault(); inputs[index + 1]?.focus(); }
};

export default function ManualResultPage() {
  const queryClient = useQueryClient();
  const pending = useQuery({ queryKey: ['pendingResults'], queryFn: () => labOrderService.pendingResults() });
  const remarks = useQuery({ queryKey: ['resultRemarks'], queryFn: () => diagnosticTestService.listMasterValues('RESULT-REMARK') });
  const [selected, setSelected] = useState<LabOrder | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [technician, setTechnician] = useState('');
  // Keyed by order + test, so typed values survive switching between tests and patients.
  const [sheets, setSheets] = useState<Record<string, Row[]>>({});
  const [saved, setSaved] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  // Keep the patient on screen even after the order leaves the pending list.
  const order = selected && (pending.data?.find((item) => item.id === selected.id) ?? selected);
  const keyOf = (testId: number) => `${order?.id}-${testId}`;
  const isDone = (test: Test) => DONE.includes(test.status) || saved.includes(keyOf(test.id));
  const completed = order?.tests.filter(isDone).length ?? 0;

  const openPatient = (item: LabOrder | null) => { setSelected(item); setOpenId(null); setError(''); };

  const load = async (test: Test) => {
    if (!order) return;
    const key = keyOf(test.id);
    setError('');
    try {
      const sheet = await diagnosticJourneyService.sheet(order.orderNumber, test.id);
      const setup = await diagnosticWorkbenchService.parametersByCode(test.testCode);
      setSheets((all) => ({ ...all, [key]: sheet.map((row) => ({ ...row, spec: readSpec(setup.find((item) => item.name === row.parameterName)?.method), value: String(test.results?.find((r) => r.parameterName === row.parameterName)?.value ?? '') })) }));
    } catch (err) { setError(message(err, 'Could not load the sub-tests')); }
  };

  const toggle = (test: Test) => {
    setError('');
    if (openId === test.id) return setOpenId(null);
    setOpenId(test.id);
    if (!sheets[keyOf(test.id)]) void load(test);
  };

  const save = useMutation({
    mutationFn: ({ orderNumber, testId, rows }: { orderNumber: string; testId: number; rows: Row[]; key: string; name: string }) =>
      diagnosticJourneyService.manual(orderNumber, testId, technician.trim(), rows),
    onSuccess: (_, { key, name }) => {
      setSaved((all) => [...all, key]);
      setOpenId(null);
      setDone(`${name} results saved.`);
      queryClient.invalidateQueries({ queryKey: ['pendingResults'] });
    },
    onError: (err: unknown) => setError(message(err, 'Could not save the result sheet')),
  });

  const submit = (test: Test) => {
    const rows = solve(sheets[keyOf(test.id)]);
    if (!technician.trim()) return setError('Technician name is required');
    if (rows.some((row) => !row.value.trim())) return setError('Enter a value for every sub-test');
    setError('');
    save.mutate({ orderNumber: order!.orderNumber, testId: test.id, rows: rows.map(({ spec: _spec, ...row }) => row), key: keyOf(test.id), name: test.testName });
  };

  const update = (key: string, index: number, patch: Partial<Row>) =>
    setSheets((all) => ({ ...all, [key]: all[key].map((row, i) => (i === index ? { ...row, ...patch } : row)) }));

  return (
    <Page title="Manual Results" subtitle={order ? 'Click a test to enter its sub-test values' : 'Click a patient to start'} badge={`${pending.data?.length ?? 0} pending`}
      error={pending.isError ? message(pending.error, 'Could not load orders') : ''} done={done} onDone={() => setDone('')}>
      {!order ? (
        <Grid rows={pending.data ?? []} loading={pending.isLoading} heads={orderHeads} words={orderWords}
          cells={(item) => orderCells(item, 'Open', () => openPatient(item))} onRow={openPatient} onEnter={openPatient} />
      ) : (
        <Box>
          <Button sx={{ ...btn, mb: 1 }} onClick={() => openPatient(null)}>Back to patient list</Button>
          <Paper elevation={0} sx={{ ...card, p: 2.5, mb: 2 }}>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} justifyContent="space-between">
              <Box>
                <Typography variant="h6" fontWeight={800} color={COLORS.navy}>{order.patientName}</Typography>
                <Typography variant="body2" color={COLORS.muted}>UHID: {order.patientUhid} · Order: {order.orderNumber} · Priority: {order.priority}</Typography>
              </Box>
              <TextField {...text} label="Technician" value={technician} onChange={(event) => setTechnician(event.target.value)} sx={{ ...inputSx, maxWidth: { md: 280 } }} />
            </Stack>
            <Typography variant="caption" color={COLORS.muted} display="block" mt={2}>{completed} of {order.tests.length} tests completed</Typography>
            <LinearProgress variant="determinate" value={order.tests.length ? (completed / order.tests.length) * 100 : 0} sx={{ mt: 0.5, height: 6, borderRadius: 3 }} />
          </Paper>

          {order.tests.map((test) => {
            const key = keyOf(test.id);
            const rows = sheets[key] && solve(sheets[key]);
            const open = openId === test.id;
            return (
              <Paper key={test.id} elevation={0} sx={{ ...card, mb: 1.5, overflow: 'hidden', borderColor: open ? COLORS.primary : COLORS.border }}>
                <Stack component="button" type="button" onClick={() => toggle(test)} aria-expanded={open} direction="row" justifyContent="space-between" alignItems="center"
                  sx={{ width: '100%', p: 2, border: 0, bgcolor: open ? '#F3F7FF' : 'transparent', cursor: 'pointer', font: 'inherit' }}>
                  <Typography fontWeight={800} color={COLORS.navy}>{test.testName}</Typography>
                  <Chip size="small" color={isDone(test) ? 'success' : rows?.some((r) => r.value) ? 'info' : 'warning'} label={isDone(test) ? 'Completed' : rows?.some((r) => r.value) ? 'Not saved' : 'Pending'} />
                </Stack>
                <Collapse in={open} unmountOnExit>
                  <Stack spacing={2} sx={{ p: 2 }} onKeyDown={nextValue}>
                    {error && <Alert severity="error" action={!rows && <Button color="inherit" onClick={() => load(test)}>Retry</Button>}>{error}</Alert>}
                    {!rows && !error && <CircularProgress size={24} sx={{ alignSelf: 'center' }} />}
                    {rows?.length === 0 && <Alert severity="info">No sub-tests are set up for this test in the test master.</Alert>}
                    {rows?.map((row, index) => (
                      <Stack key={row.parameterName} direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'flex-start' }}>
                        <Box sx={{ width: '100%' }}>
                          <Typography variant="body2" fontWeight={700} color={COLORS.navy}>{row.parameterName}</Typography>
                          <Typography variant="caption" color={COLORS.muted}>Range: {row.referenceRange || '-'} {row.unit} · Previous: {row.previousValue || '-'}</Typography>
                          {row.spec?.i && <Typography variant="caption" display="block">{row.spec.i}</Typography>}
                        </Box>
                        <TextField {...text} label="Value" select={row.spec?.t === 'DROPDOWN'} disabled={row.spec?.t === 'FORMULA'} sx={{ ...inputSx, minWidth: 180 }} value={row.value} inputProps={{ 'data-value': true }} error={outOfRange(row.value, row.referenceRange)}
                          helperText={outOfRange(row.value, row.referenceRange) ? 'Out of range' : undefined} onChange={(event) => update(key, index, { value: event.target.value })}>
                          {row.spec?.t === 'DROPDOWN' && row.spec.o?.split('|').map((option) => <MenuItem key={option} value={option.trim()}>{option.trim()}</MenuItem>)}
                        </TextField>
                        <TextField {...text} select label="Remark" value={row.remarks || ''} onChange={(event) => update(key, index, { remarks: event.target.value })}>
                          <MenuItem value="">None</MenuItem>
                          {(remarks.data ?? []).map((item) => <MenuItem key={item.id} value={item.name}>{item.name}</MenuItem>)}
                        </TextField>
                      </Stack>
                    ))}
                    {!!rows?.length && <Button variant="contained" sx={{ ...btn, alignSelf: 'flex-end' }} disabled={save.isPending} onClick={() => submit(test)}>Save {test.testName}</Button>}
                  </Stack>
                </Collapse>
              </Paper>
            );
          })}
        </Box>
      )}
    </Page>
  );
}