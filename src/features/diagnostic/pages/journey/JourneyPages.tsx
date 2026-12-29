import { navyBand } from '../../components/pageTheme';
import { useState, type ReactNode } from 'react';
import { Alert, Box, Button, Card, CardContent, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useMutation, useQuery } from '@tanstack/react-query';
import { labOrderService } from '../../services/labOrderService';
import { diagnosticTestService } from '../../services/diagnosticTestService';
import { diagnosticJourneyService, type ViewRow } from '../../services/diagnosticJourneyService';
import { readApiError } from '../../../../shared/services/apiError';
import type { LabOrder } from '../../types/lab.types';

function Shell({ title, help, children }: { title: string; help: string; children: ReactNode }) {
  return <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 900 }}><Box sx={{ ...navyBand, mb: 2 }}><Typography variant="h5" fontWeight={800}>{title}</Typography><Typography sx={{ mt: 0.5 }}>{help}</Typography></Box>{children}</Box>;
}

function useNote() {
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  return {
    error, success,
    fail: (err: unknown, fallback: string) => { setSuccess(''); setError(err instanceof Error && !('response' in err) ? err.message : readApiError(err, fallback)); },
    ok: (message: string) => { setError(''); setSuccess(message); },
    banner: <>{error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}{success ? <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert> : null}</>,
  };
}

export { default as ReceiveInLabPage } from './LabAcknowledgePage';
export { default as SampleNumberPage } from './SampleNumberPage';
export { default as ManualSheetPage } from './ManualResultPage';
export { MachineAcceptPage } from './MachineResultPages';
export { default as HandoverPage } from './ApprovalPage';

export function RadiologyFlowPage() {
  const note = useNote();
  const [orderNumber, setOrderNumber] = useState('');
  const [order, setOrder] = useState<LabOrder | null>(null);
  const [testId, setTestId] = useState<number | ''>('');
  const [text, setText] = useState('');
  const templates = useQuery({ queryKey: ['radiologyTemplates'], queryFn: () => diagnosticTestService.listMasterValues('RADIOLOGY-TEMPLATE') });
  const radiologyTests = (order?.tests ?? []).filter((test) => test.category === 'RADIOLOGY');
  const load = useMutation({
    mutationFn: () => labOrderService.getByOrderNumber(orderNumber.trim()),
    onSuccess: (data) => { setOrder(data); setTestId(''); note.ok(`${data.orderNumber} loaded.`); },
    onError: (err: unknown) => note.fail(err, 'Order not found'),
  });
  const accept = useMutation({ mutationFn: () => diagnosticJourneyService.acceptStudy(orderNumber.trim()), onSuccess: () => note.ok('The radiology room accepted the study.'), onError: (err: unknown) => note.fail(err, 'Could not accept the study') });
  const report = useMutation({
    mutationFn: () => {
      if (!testId) throw new Error('Select the radiology test');
      if (!text.trim()) throw new Error('Write the report');
      return diagnosticJourneyService.radiologyReport(orderNumber.trim(), Number(testId), text.trim());
    },
    onSuccess: () => note.ok('Report saved. It now waits for the same approval and hand over.'),
    onError: (err: unknown) => note.fail(err, 'Could not save the report'),
  });
  return (
    <Shell title="Radiology" help="The room accepts the study, then the report is written from the template. After that it uses the same approval and hand over as a lab test.">
      {note.banner}
      <Card><CardContent><Stack spacing={1.5}>
        <TextField label="Lab order number" value={orderNumber} onChange={(event) => setOrderNumber(event.target.value)} />
        <Button variant="outlined" onClick={() => load.mutate()}>Load order</Button>
        <Button variant="contained" onClick={() => accept.mutate()}>Room accepts the study</Button>
        <TextField select label="Radiology test" value={testId} onChange={(event) => setTestId(Number(event.target.value))}>
          {radiologyTests.map((test) => <MenuItem key={test.id} value={test.id}>{test.testName}</MenuItem>)}
        </TextField>
        <TextField select label="Template" value="" onChange={(event) => setText(event.target.value)}>
          <MenuItem value="">Start from a blank report</MenuItem>
          {(templates.data ?? []).map((item) => <MenuItem key={item.id} value={item.description || item.name}>{item.name}</MenuItem>)}
        </TextField>
        <TextField label="Report" multiline minRows={4} value={text} onChange={(event) => setText(event.target.value)} />
        <Button variant="outlined" onClick={() => report.mutate()}>Save report</Button>
      </Stack></CardContent></Card>
    </Shell>
  );
}

export function FlowViewsPage() {
  const views = useQuery({ queryKey: ['diagnosticViews'], queryFn: () => diagnosticJourneyService.views() });
  const blocks: Array<[string, ViewRow[] | undefined]> = [
    ['Still moving', views.data?.pending],
    ['Critical values', views.data?.critical],
    ['Sent outside', views.data?.outsource],
  ];
  return (
    <Shell title="Lists" help="These lists only show where work stands. They do not move a sample.">
      {views.isError ? <Alert severity="error">{readApiError(views.error, 'Could not load the lists')}</Alert> : null}
      {blocks.map(([title, rows]) => (
        <Box key={title} sx={{ mb: 2 }}>
          <Typography fontWeight={800}>{title}</Typography>
          {(rows ?? []).slice(0, 20).map((row, index) => <Typography key={`${row.orderNumber}-${index}`} variant="body2">{row.orderNumber} · {row.testName} · {row.detail} · {row.place || ''}</Typography>)}
        </Box>
      ))}
      <Typography fontWeight={800}>Hours so far</Typography>
      {(views.data?.tat ?? []).slice(0, 20).map((row) => <Typography key={row.orderNumber} variant="body2">{row.orderNumber} · {row.hours} hours · {row.approved ? 'approved' : 'still open'}</Typography>)}
    </Shell>
  );
}