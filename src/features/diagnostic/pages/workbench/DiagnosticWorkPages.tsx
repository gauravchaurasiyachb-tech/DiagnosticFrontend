import { useState, type ReactNode } from 'react';
import { Alert, Box, Button, Card, CardContent, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { diagnosticTestService } from '../../services/diagnosticTestService';
import { diagnosticWorkbenchService } from '../../services/diagnosticWorkbenchService';
import { diagnosticJourneyService } from '../../services/diagnosticJourneyService';
import { readApiError } from '../../../../shared/services/apiError';


function PageShell({ title, help, children }: { title: string; help: string; children: ReactNode }) {
  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 980 }}>
      <Typography variant="h5" fontWeight={800}>{title}</Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>{help}</Typography>
      {children}
    </Box>
  );
}

function useMessage() {
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  return {
    error,
    success,
    fail: (err: unknown, fallback: string) => {
      setSuccess('');
      setError(err instanceof Error && !('response' in err) ? err.message : readApiError(err, fallback));
    },
    ok: (message: string) => {
      setError('');
      setSuccess(message);
    },
    banner: (
      <>
        {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
        {success ? <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert> : null}
      </>
    ),
  };
}

export function SubTestMasterPage() {
  const message = useMessage();
  const queryClient = useQueryClient();
  const tests = useQuery({ queryKey: ['diagnosticTests'], queryFn: () => diagnosticTestService.list() });
  const [testId, setTestId] = useState<number | ''>('');
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [range, setRange] = useState('');
  const [method, setMethod] = useState('');
  const [parameterId, setParameterId] = useState<number | ''>('');
  const [sex, setSex] = useState('ANY');
  const [ageFrom, setAgeFrom] = useState('0');
  const [ageTo, setAgeTo] = useState('120');
  const [band, setBand] = useState('');
  const [criticalLow, setCriticalLow] = useState('');
  const [criticalHigh, setCriticalHigh] = useState('');
  const parameters = useQuery({
    queryKey: ['testParameters', testId],
    queryFn: () => diagnosticWorkbenchService.parameters(Number(testId)),
    enabled: Boolean(testId),
  });
  const save = useMutation({
    mutationFn: () => {
      if (!testId) throw new Error('Select a test');
      if (!name.trim()) throw new Error('Sub-test name is required');
      return diagnosticWorkbenchService.addParameter(Number(testId), { name, unit, referenceRange: range, method });
    },
    onSuccess: () => {
      setName('');
      queryClient.invalidateQueries({ queryKey: ['testParameters', testId] });
      message.ok('Sub-test saved. Manual result entry will show this row.');
    },
    onError: (err: unknown) => message.fail(err, 'Could not save the sub-test'),
  });
  const addRange = useMutation({
    mutationFn: () => {
      if (!parameterId) throw new Error('Select the sub-test this range belongs to');
      const from = Number(ageFrom);
      const to = Number(ageTo);
      if (!band.trim()) throw new Error('Normal range is required');
      if (Number.isNaN(from) || Number.isNaN(to) || from > to) throw new Error('Age from must be less than or equal to age to');
      return diagnosticJourneyService.addRange(Number(parameterId), {
        sex,
        ageFromYears: from,
        ageToYears: to,
        referenceRange: band.trim(),
        criticalLow: criticalLow.trim() ? Number(criticalLow) : undefined,
        criticalHigh: criticalHigh.trim() ? Number(criticalHigh) : undefined,
      });
    },
    onSuccess: () => message.ok('Age and sex range saved. The result sheet uses it for a matching patient.'),
    onError: (err: unknown) => message.fail(err, 'Could not save the range'),
  });

  return (
    <PageShell title="Sub-test master" help="A test such as CBC is made of smaller rows: Haemoglobin, WBC, Platelets. Add those rows here. The manual result screen loads them automatically.">
      {message.banner}
      <Card><CardContent>
        <Stack spacing={1.5}>
          <TextField select label="Test" value={testId} onChange={(event) => setTestId(Number(event.target.value))}>
            {(tests.data ?? []).map((test) => <MenuItem key={test.id} value={test.id}>{test.name} ({test.code})</MenuItem>)}
          </TextField>
          <TextField label="Sub-test name" value={name} onChange={(event) => setName(event.target.value)} helperText="Required" />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <TextField fullWidth label="Unit" value={unit} onChange={(event) => setUnit(event.target.value)} />
            <TextField fullWidth label="Normal range" value={range} onChange={(event) => setRange(event.target.value)} placeholder="12-16" />
            <TextField fullWidth label="Method" value={method} onChange={(event) => setMethod(event.target.value)} />
          </Stack>
          <Button variant="contained" disabled={save.isPending} onClick={() => save.mutate()}>Add sub-test</Button>
          {(parameters.data ?? []).map((row) => (
            <Stack key={row.id} direction="row" justifyContent="space-between">
              <Typography>{row.sortOrder}. {row.name} {row.unit ? `(${row.unit})` : ''} {row.referenceRange || ''}</Typography>
              <Button size="small" color="warning" onClick={() => diagnosticWorkbenchService.deleteParameter(Number(testId), row.id).then(() => queryClient.invalidateQueries({ queryKey: ['testParameters', testId] }))}>Remove</Button>
            </Stack>
          ))}
          <Typography fontWeight={700} sx={{ pt: 1 }}>Range by age and sex</Typography>
          <TextField select label="Sub-test" value={parameterId} onChange={(event) => setParameterId(Number(event.target.value))}>
            {(parameters.data ?? []).map((row) => <MenuItem key={row.id} value={row.id}>{row.name}</MenuItem>)}
          </TextField>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <TextField select fullWidth label="Sex" value={sex} onChange={(event) => setSex(event.target.value)}>
              <MenuItem value="ANY">Any</MenuItem>
              <MenuItem value="MALE">Male</MenuItem>
              <MenuItem value="FEMALE">Female</MenuItem>
            </TextField>
            <TextField fullWidth label="Age from (years)" value={ageFrom} onChange={(event) => setAgeFrom(event.target.value)} />
            <TextField fullWidth label="Age to (years)" value={ageTo} onChange={(event) => setAgeTo(event.target.value)} />
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <TextField fullWidth label="Normal range" value={band} onChange={(event) => setBand(event.target.value)} placeholder="12-16" />
            <TextField fullWidth label="Critical low" value={criticalLow} onChange={(event) => setCriticalLow(event.target.value)} />
            <TextField fullWidth label="Critical high" value={criticalHigh} onChange={(event) => setCriticalHigh(event.target.value)} />
          </Stack>
          <Button variant="outlined" disabled={addRange.isPending} onClick={() => addRange.mutate()}>Save range</Button>
        </Stack>
      </CardContent></Card>
    </PageShell>
  );
}

function OrderAction({ title, help, label, fieldLabel, submit }: { title: string; help: string; label: string; fieldLabel: string; submit: (orderNumber: string, value: string) => Promise<unknown> }) {
  const message = useMessage();
  const [orderNumber, setOrderNumber] = useState('');
  const [value, setValue] = useState('');
  const action = useMutation({
    mutationFn: () => {
      if (!orderNumber.trim()) throw new Error('Order number is required');
      if (!value.trim()) throw new Error(`${fieldLabel} is required`);
      return submit(orderNumber.trim(), value.trim());
    },
    onSuccess: () => message.ok('Saved.'),
    onError: (err: unknown) => message.fail(err, 'Could not save'),
  });
  return (
    <PageShell title={title} help={help}>
      {message.banner}
      <Card><CardContent>
        <Stack spacing={1.5}>
          <TextField label="Lab order number" value={orderNumber} onChange={(event) => setOrderNumber(event.target.value)} />
          <TextField label={fieldLabel} value={value} onChange={(event) => setValue(event.target.value)} />
          <Button variant="contained" disabled={action.isPending} onClick={() => action.mutate()}>{label}</Button>
        </Stack>
      </CardContent></Card>
    </PageShell>
  );
}


export const ReportUploadPage = () => <OrderAction title="Report upload" help="Store the file name of a scanned or external report against the lab order." label="Attach" fieldLabel="File name" submit={(orderNumber, value) => diagnosticWorkbenchService.attachReport(orderNumber, value)} />;


export function ConsumptionPage() {
  const message = useMessage();
  const queryClient = useQueryClient();
  const rows = useQuery({ queryKey: ['labConsumption'], queryFn: () => diagnosticWorkbenchService.consumption() });
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const save = useMutation({
    mutationFn: () => {
      const parsed = Number(quantity);
      if (!itemName.trim()) throw new Error('Item name is required');
      if (!quantity.trim() || Number.isNaN(parsed) || parsed <= 0) throw new Error('Quantity must be greater than zero');
      return diagnosticWorkbenchService.consume({ itemName, quantity: parsed, unit, orderNumber });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['labConsumption'] });
      message.ok('Consumption recorded.');
      setItemName('');
      setQuantity('');
    },
    onError: (err: unknown) => message.fail(err, 'Could not record consumption'),
  });
  return (
    <PageShell title="Lab consumption" help="Record reagent or film used for a test. This is the stock note from the old consumption screen, kept to the fields a lab actually fills.">
      {message.banner}
      <Card sx={{ mb: 2 }}><CardContent>
        <Stack spacing={1.5}>
          <TextField label="Item" value={itemName} onChange={(event) => setItemName(event.target.value)} />
          <TextField label="Quantity" type="number" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
          <TextField label="Unit" value={unit} onChange={(event) => setUnit(event.target.value)} />
          <TextField label="Order number" value={orderNumber} onChange={(event) => setOrderNumber(event.target.value)} />
          <Button variant="contained" onClick={() => save.mutate()}>Record</Button>
        </Stack>
      </CardContent></Card>
      {(rows.data ?? []).map((row) => <Typography key={row.id}>{row.itemName} · {row.quantity} {row.unit || ''} {row.orderNumber ? `· ${row.orderNumber}` : ''}</Typography>)}
    </PageShell>
  );
}
