import { useState, type ReactNode } from 'react';
import { Box, Button, Chip, Dialog, DialogContent, IconButton, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import PlaylistAddIcon from '@mui/icons-material/PlaylistAdd';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { diagnosticTestService } from '../../services/diagnosticTestService';
import { diagnosticWorkbenchService, type TestParameter } from '../../services/diagnosticWorkbenchService';
import { diagnosticJourneyService } from '../../services/diagnosticJourneyService';
import { MasterType, type SampleType, type TestCategory } from '../../types/lab.types';
import { actionSx, btn, card, text, message, Page, Grid } from '../../components/labUi';
import { calculate, readSpec, type ValueType } from '../../utils/valueSpec';

type Form = Record<string, string>;

function Pop({ title, onClose, onSave, saving, error, children }: { title: string; onClose: () => void; onSave: () => void; saving: boolean; error: unknown; children: ReactNode }) {
  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: '10px', overflow: 'hidden' } }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 4, py: 2.5, color: '#fff', bgcolor: '#17325C' }}>
        <Typography fontSize={22} fontWeight={800}>{title}</Typography>
        <IconButton aria-label="Close" onClick={onClose} sx={{ color: '#fff' }}><CloseIcon /></IconButton>
      </Stack>
      <DialogContent sx={{ px: 4, py: 0, bgcolor: '#F5F8FD' }}>
        {!!error && <Typography color="error" variant="body2" mt={2}>{message(error, 'Could not save')}</Typography>}
        {/* Two columns on wider screens; anything marked "wide" takes the full row. */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2.5, py: 3, '& .wide': { gridColumn: '1 / -1' }, '& .MuiOutlinedInput-root': { bgcolor: '#fff', minHeight: 48 } }}>
          {children}
        </Box>
      </DialogContent>
      <Stack direction="row" justifyContent="flex-end" spacing={1.5} sx={{ px: 4, py: 2, borderTop: '1px solid #E6EDF6' }}>
        <Button variant="outlined" sx={{ ...btn, px: 3 }} onClick={onClose}>Cancel</Button>
        <Button variant="contained" sx={{ ...btn, px: 5 }} disabled={saving} onClick={onSave}>Save</Button>
      </Stack>
    </Dialog>
  );
}

export default function SubTestMasterPage() {
  const queryClient = useQueryClient();
  const [testId, setTestId] = useState<number | ''>('');
  const [pop, setPop] = useState<'test' | 'sub' | 'range' | 'existing' | null>(null);
  const [form, setForm] = useState<Form>({});
  const [done, setDone] = useState('');
  const tests = useQuery({ queryKey: ['diagnosticTests'], queryFn: () => diagnosticTestService.list() });
  const parameters = useQuery({ queryKey: ['testParameters', testId], queryFn: () => diagnosticWorkbenchService.parameters(Number(testId)), enabled: !!testId });
  const categories = useQuery({ queryKey: ['diagnosticMasterValues', MasterType.TEST_CATEGORY], queryFn: () => diagnosticTestService.listMasterValues(MasterType.TEST_CATEGORY) });
  const samples = useQuery({ queryKey: ['diagnosticMasterValues', MasterType.SAMPLE_TYPE], queryFn: () => diagnosticTestService.listMasterValues(MasterType.SAMPLE_TYPE) });
  const rows = testId ? parameters.data ?? [] : [];
  const type = (form.type || 'NUMERIC') as ValueType;
  // Other main tests that are not already a sub-test here.
  const others = (tests.data ?? []).filter((test) => test.id !== testId && !rows.some((row) => row.name.toLowerCase() === test.name.toLowerCase()));
  const need = (ok: unknown, note: string) => { if (!ok) throw new Error(note); };

  const save = useMutation({
    mutationFn: async () => {
      const f = (key: string) => (form[key] ?? '').trim();
      if (pop === 'test') {
        need(f('name') && f('category') && f('sample'), 'Name, category and sample type are required');
        need(/^\d+(\.\d{1,2})?$/.test(f('price')), 'Enter a valid price');
        const created = await diagnosticTestService.create({ name: f('name'), shortName: f('short'), category: f('category') as TestCategory, testGroup: '', sampleType: f('sample') as SampleType, price: Number(f('price')), isActive: true });
        setTestId(created.id);
        return 'Main test added.';
      }
      if (pop === 'range') {
        need(f('range') && Number(f('from') || 0) <= Number(f('to') || 120), 'Enter a range and a valid age band');
        await diagnosticJourneyService.addRange(Number(form.id), { sex: f('sex') || 'ANY', ageFromYears: Number(f('from') || 0), ageToYears: Number(f('to') || 120), referenceRange: f('range'), criticalLow: f('low') ? Number(f('low')) : undefined, criticalHigh: f('high') ? Number(f('high')) : undefined });
        return 'Age and sex range saved.';
      }
      if (pop === 'existing') {
        const chosen = others.filter((test) => f('ids').split(',').includes(String(test.id)));
        need(testId && chosen.length, 'Select at least one test');
        for (const test of chosen) await diagnosticWorkbenchService.addParameter(Number(testId), { name: test.name, unit: '', referenceRange: '', method: JSON.stringify({ t: 'NUMERIC' }) });
        return `${chosen.length} test(s) added as sub-test.`;
      }
      need(testId && f('name'), 'Sub-test name is required');
      need(!rows.some((row) => row.name.toLowerCase() === f('name').toLowerCase()), 'This sub-test already exists');
      if (type === 'DROPDOWN') need(f('options').split('|').filter((item) => item.trim()).length > 1, 'Enter at least two options, like Positive | Negative');
      if (type === 'FORMULA') {
        const ones = Object.fromEntries(rows.map((row) => [row.name.toLowerCase(), '1']));
        need(/\{.+\}/.test(f('formula')) && calculate(f('formula'), ones) !== '', 'Formula is not valid. Use sub-test names in { }');
      }
      const method = JSON.stringify({ t: type, m: f('method') || undefined, o: type === 'DROPDOWN' ? f('options') : undefined, f: type === 'FORMULA' ? f('formula') : undefined, i: f('note') || undefined });
      need(method.length <= 250, 'Method, options and interpretation are too long');
      await diagnosticWorkbenchService.addParameter(Number(testId), { name: f('name'), unit: f('unit'), referenceRange: f('range'), method });
      return 'Sub-test added.';
    },
    onError: () => queryClient.invalidateQueries({ queryKey: ['testParameters'] }),
    onSuccess: (note) => { setPop(null); setDone(note); queryClient.invalidateQueries({ queryKey: ['diagnosticTests'] }); queryClient.invalidateQueries({ queryKey: ['testParameters'] }); },
  });
  const remove = useMutation({
    mutationFn: (row: TestParameter) => diagnosticWorkbenchService.deleteParameter(Number(testId), row.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['testParameters'] }),
  });

  const open = (next: 'test' | 'sub' | 'range' | 'existing', values: Form = {}) => { save.reset(); setForm(values); setPop(next); };
  const field = (key: string, label: string, options?: string[], extra?: object) => (
    <TextField {...text} fullWidth label={label} select={!!options} value={form[key] ?? ''} onChange={(event) => setForm((now) => ({ ...now, [key]: event.target.value }))} {...extra}>
      {options?.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
    </TextField>
  );
  const problem = tests.error || parameters.error || remove.error;

  return (
    <Page title="Sub-test Master" subtitle="Choose a main test, then set up its sub-tests" badge={`${rows.length} sub-tests`}
      error={problem ? message(problem, 'Something went wrong') : ''} done={done} onDone={() => setDone('')}>
      <Paper elevation={0} sx={{ ...card, p: 2, mb: 2 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} gap={1.5}>
          <TextField {...text} select label="Main test" value={testId} onChange={(event) => setTestId(Number(event.target.value))} sx={{ width: { xs: '100%', md: 340 } }}>
            {(tests.data ?? []).map((test) => <MenuItem key={test.id} value={test.id}>{test.name}</MenuItem>)}
          </TextField>
          <Stack direction={{ xs: 'column', sm: 'row' }} gap={1}>
            <Button variant="outlined" sx={btn} startIcon={<AddIcon />} onClick={() => open('test')}>New Main Test</Button>
            <Button variant="contained" sx={btn} startIcon={<AddIcon />} disabled={!testId} onClick={() => open('sub')}>Add Sub-test</Button>
            <Button sx={actionSx} startIcon={<PlaylistAddIcon />} disabled={!testId} onClick={() => open('existing')}>Add Existing Test</Button>
          </Stack>
        </Stack>
      </Paper>
      {!testId && <Typography mb={1.5}>Select a main test to see its sub-tests.</Typography>}
      <Grid key={testId} rows={rows} loading={!!testId && parameters.isLoading} searchLabel="Search sub-test..."
        heads={['Sub-test', 'Value type', 'Unit', 'Range', 'Setup / Interpretation', 'Actions']}
        words={(row) => [row.name, row.unit]}
        cells={(row) => {
          const spec = readSpec(row.method);
          return [
            <b>{row.name}</b>,
            <Chip size="small" label={spec.t} />,
            row.unit || '-',
            row.referenceRange || '-',
            <Box>{spec.o || spec.f || spec.m || '-'}{spec.i && <Typography variant="caption" display="block">{spec.i}</Typography>}</Box>,
            <Stack direction="row" spacing={1}>
              <Button size="small" sx={actionSx} onClick={() => open('range', { id: String(row.id), label: row.name })}>Age / Sex range</Button>
              <IconButton size="small" aria-label="Delete sub-test" sx={{ color: '#E05252', bgcolor: '#FFF0F0' }} onClick={() => window.confirm(`Delete ${row.name}?`) && remove.mutate(row)}><DeleteOutlineIcon fontSize="small" /></IconButton>
            </Stack>,
          ];
        }} />

      {pop && (
        <Pop title={pop === 'existing' ? 'Add Existing Test' : pop === 'test' ? 'New Main Test' : pop === 'sub' ? 'Add Sub-test' : `Range: ${form.label}`} onClose={() => setPop(null)} onSave={() => save.mutate()} saving={save.isPending} error={save.error}>
          {pop === 'test' && <>
            {field('name', 'Test name')}{field('short', 'Short name')}
            {field('category', 'Category', (categories.data ?? []).filter((item) => item.isActive).map((item) => item.name))}
            {field('sample', 'Sample type', (samples.data ?? []).filter((item) => item.isActive).map((item) => item.name))}
            {field('price', 'Price (₹)')}
          </>}
          {pop === 'existing' && (
            <TextField {...text} className="wide" fullWidth select label="Select tests" SelectProps={{ multiple: true }} value={form.ids ? form.ids.split(',') : []}
              onChange={(event) => setForm({ ids: ([] as string[]).concat(event.target.value as unknown as string[]).join(',') })}>
              {others.map((test) => <MenuItem key={test.id} value={String(test.id)}>{test.name}</MenuItem>)}
            </TextField>
          )}
          {pop === 'sub' && <>
            {field('name', 'Sub-test name')}
            {field('type', 'Value type', ['NUMERIC', 'TEXT', 'DROPDOWN', 'FORMULA'], { value: type })}
            {field('unit', 'Unit')}
            {(type === 'NUMERIC' || type === 'FORMULA') && field('range', 'Normal range (12-16)')}
            {type === 'DROPDOWN' && field('options', 'Options (Positive | Negative)')}
            {type === 'FORMULA' && <>
              {field('formula', 'Formula, e.g. {Total Protein} - {Albumin}', undefined, { className: 'wide' })}
              <Stack className="wide" direction="row" flexWrap="wrap" gap={0.75}>
                {rows.map((row) => <Chip key={row.id} size="small" label={row.name} onClick={() => setForm((now) => ({ ...now, formula: `${now.formula ?? ''}{${row.name}}` }))} />)}
              </Stack>
            </>}
            {field('method', 'Method (optional)')}
            {field('note', 'Interpretation', undefined, { multiline: true, minRows: 3, className: 'wide' })}
          </>}
          {pop === 'range' && <>
            {field('sex', 'Sex', ['ANY', 'MALE', 'FEMALE'], { value: form.sex || 'ANY' })}
            {field('from', 'Age from (years)')}{field('to', 'Age to (years)')}
            {field('range', 'Normal range')}{field('low', 'Critical low')}{field('high', 'Critical high')}
          </>}
        </Pop>
      )}
    </Page>
  );
}