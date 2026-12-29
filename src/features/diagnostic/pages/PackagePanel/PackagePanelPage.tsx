import { useState, type ReactNode } from 'react';
import {
  Autocomplete, Box, Button, Chip, Dialog, DialogContent, IconButton, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import { actionSx, btn, text, Grid, Page } from '../../components/labUi';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { diagnosticTestService } from '../../services/diagnosticTestService';
import {
  diagnosticPackageService,
  type DiagnosticPackage,
  type PackageNature,
} from '../../services/diagnosticPackageService';
import { diagnosticJourneyService } from '../../services/diagnosticJourneyService';
import { readApiError } from '../../../../shared/services/apiError';
import type { DiagnosticTest } from '../../types/lab.types';

const money = (value: number) => `₹${Number(value || 0).toFixed(2)}`;

function Pop({ title, error, saving, action, onSave, onClose, children }: { title: string; error: string; saving: boolean; action: string; onSave: () => void; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: '10px', overflow: 'hidden' } }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 4, py: 2.5, color: '#fff', bgcolor: '#17325C' }}>
        <Typography fontSize={22} fontWeight={800}>{title}</Typography>
        <IconButton aria-label="Close" onClick={onClose} sx={{ color: '#fff' }}><CloseIcon /></IconButton>
      </Stack>
      <DialogContent sx={{ px: 4, py: 0, bgcolor: '#F5F8FD' }}>
        {error && <Typography color="error" variant="body2" mt={2}>{error}</Typography>}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2.5, py: 3, '& .wide': { gridColumn: '1 / -1' }, '& .MuiOutlinedInput-root': { bgcolor: '#fff', minHeight: 48 } }}>
          {children}
        </Box>
      </DialogContent>
      <Stack direction="row" justifyContent="flex-end" spacing={1.5} sx={{ px: 4, py: 2, borderTop: '1px solid #E6EDF6' }}>
        <Button variant="outlined" sx={{ ...btn, px: 3 }} onClick={onClose}>Cancel</Button>
        <Button variant="contained" sx={{ ...btn, px: 5 }} disabled={saving} onClick={onSave}>{action}</Button>
      </Stack>
    </Dialog>
  );
}

export default function PackagePanelPage() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<DiagnosticPackage | null>(null);
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [nature, setNature] = useState<PackageNature>('PACKAGE');
  const [price, setPrice] = useState('');
  const [selectedTests, setSelectedTests] = useState<DiagnosticTest[]>([]);
  const [pop, setPop] = useState<'package' | 'rate' | null>(null);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [rateCode, setRateCode] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [effectiveTo, setEffectiveTo] = useState('');
  const [ratePrice, setRatePrice] = useState('');

  const { data: packages = [], isLoading, isError, error } = useQuery({
    queryKey: ['diagnosticPackages'],
    queryFn: () => diagnosticPackageService.list(),
  });
  const { data: tests = [] } = useQuery({
    queryKey: ['diagnosticTests'],
    queryFn: () => diagnosticTestService.list(),
  });
  const activeTests = tests.filter((test) => test.isActive);

  const reset = () => {
    setEditing(null);
    setName('');
    setShortName('');
    setNature('PACKAGE');
    setPrice('');
    setSelectedTests([]);
    setFormError('');
  };

  const load = (panel: DiagnosticPackage) => {
    setEditing(panel);
    setName(panel.name);
    setShortName(panel.shortName ?? '');
    setNature(panel.nature);
    setPrice(String(panel.price));
    setSelectedTests(activeTests.filter((test) => panel.tests.some((item) => item.code === test.code)));
    setFormError('');
    setFormSuccess('');
    setPop('package');
  };

  const save = useMutation({
    mutationFn: () => {
      if (!name.trim()) throw new Error('Package name is required');
      const parsed = Number(price);
      if (!price.trim() || Number.isNaN(parsed) || parsed < 0) throw new Error('Enter a price of zero or more');
      if (selectedTests.length === 0) throw new Error('Select at least one test');
      const payload = {
        name: name.trim(),
        shortName: shortName.trim() || undefined,
        nature,
        price: parsed,
        testCodes: selectedTests.map((test) => test.code),
        isActive: editing?.isActive ?? true,
      };
      return editing
        ? diagnosticPackageService.update(editing.id, payload)
        : diagnosticPackageService.create(payload);
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['diagnosticPackages'] });
      setFormError('');
      setFormSuccess(`${saved.name} saved. Code ${saved.code}.`);
      reset();
      setPop(null);
    },
    onError: (err: unknown) => {
      setFormSuccess('');
      setFormError(err instanceof Error && !('response' in err) ? err.message : readApiError(err, 'Could not save the package'));
    },
  });

  const addRate = useMutation({
    mutationFn: () => {
      if (!rateCode) throw new Error('Select a package');
      const parsed = Number(ratePrice);
      if (!effectiveFrom) throw new Error('Effective from date is required');
      if (!ratePrice.trim() || Number.isNaN(parsed) || parsed < 0) throw new Error('Enter a price of zero or more');
      return diagnosticJourneyService.addRate(rateCode, {
        organizationName: organizationName.trim() || undefined,
        effectiveFrom,
        effectiveTo: effectiveTo || undefined,
        price: parsed,
      });
    },
    onSuccess: () => {
      setPop(null);
      setFormError('');
      setFormSuccess('Package rate saved. An order uses the rate that matches the organization and the order date.');
    },
    onError: (err: unknown) => {
      setFormSuccess('');
      setFormError(err instanceof Error && !('response' in err) ? err.message : readApiError(err, 'Could not save the package rate'));
    },
  });

  const toggle = useMutation({
    mutationFn: (panel: DiagnosticPackage) => diagnosticPackageService.updateStatus(panel.id, !panel.isActive),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['diagnosticPackages'] }),
    onError: (err: unknown) => setFormError(readApiError(err, 'Could not change package status')),
  });

  const openNew = () => { reset(); setFormSuccess(''); setPop('package'); };
  const openRate = (code: string) => {
    setRateCode(code);
    setOrganizationName('');
    setEffectiveFrom('');
    setEffectiveTo('');
    setRatePrice('');
    setFormError('');
    setFormSuccess('');
    setPop('rate');
  };
  const close = () => { setPop(null); reset(); };

  return (
    <Page title="Package / Panel" subtitle="One price covers the selected tests" badge={`${packages.length} packages`}
      error={isError ? readApiError(error, 'Could not load packages') : pop ? '' : formError} done={formSuccess} onDone={() => setFormSuccess('')}
      actions={<Button variant="contained" sx={btn} startIcon={<AddIcon />} onClick={openNew}>New Package</Button>}>
      <Grid rows={packages} loading={isLoading} searchLabel="Search package, code or test..." sizes={[10, 25, 50]}
        heads={['Package', 'Nature', 'Tests', 'Price', 'Status', 'Actions']}
        words={(panel) => [panel.name, panel.shortName, panel.code, ...panel.tests.map((test) => test.name)]}
        cells={(panel) => [
          <><b>{panel.name}</b><Typography variant="caption" display="block">{panel.code}</Typography></>,
          panel.nature,
          panel.tests.map((test) => test.name).join(', ') || 'No tests',
          money(panel.price),
          <Chip size="small" label={panel.isActive ? 'Active' : 'Inactive'} color={panel.isActive ? 'success' : 'default'} />,
          <Stack direction="row" spacing={1}>
            <Button size="small" sx={actionSx} onClick={() => load(panel)}>Edit</Button>
            <Button size="small" sx={btn} onClick={() => openRate(panel.code)}>Rate</Button>
            <Button size="small" sx={btn} color={panel.isActive ? 'warning' : 'success'} disabled={toggle.isPending} onClick={() => toggle.mutate(panel)}>
              {panel.isActive ? 'Deactivate' : 'Activate'}
            </Button>
          </Stack>,
        ]} />

      {pop === 'package' && (
        <Pop title={editing ? `Edit ${editing.code}` : 'New Package'} error={formError} saving={save.isPending} action={editing ? 'Update' : 'Save'} onSave={() => save.mutate()} onClose={close}>
          <TextField {...text} fullWidth label="Name" required value={name} onChange={(event) => setName(event.target.value)} />
          <TextField {...text} fullWidth label="Short name" value={shortName} onChange={(event) => setShortName(event.target.value)} />
          <TextField {...text} fullWidth select label="Nature" value={nature} onChange={(event) => setNature(event.target.value as PackageNature)}>
            <MenuItem value="PACKAGE">Package</MenuItem>
            <MenuItem value="PANEL">Panel</MenuItem>
          </TextField>
          <TextField {...text} fullWidth label="Price" type="number" required value={price} onChange={(event) => setPrice(event.target.value)} helperText="Charged once for the whole package" />
          <Autocomplete
            className="wide"
            multiple
            options={activeTests}
            value={selectedTests}
            onChange={(_, value) => setSelectedTests(value)}
            getOptionLabel={(option) => `${option.name} (${option.code})`}
            isOptionEqualToValue={(option, value) => option.code === value.code}
            renderInput={(params) => <TextField {...params} label="Tests" helperText={selectedTests.length === 0 ? 'Select at least one test' : `${selectedTests.length} selected`} />}
          />
        </Pop>
      )}

      {pop === 'rate' && (
        <Pop title="Rate by organization and date" error={formError} saving={addRate.isPending} action="Save rate" onSave={() => addRate.mutate()} onClose={close}>
          <TextField {...text} className="wide" fullWidth select label="Package" value={rateCode} onChange={(event) => setRateCode(event.target.value)}>
            {packages.map((panel) => <MenuItem key={panel.id} value={panel.code}>{panel.name} ({panel.code})</MenuItem>)}
          </TextField>
          <TextField {...text} fullWidth label="Organization" value={organizationName} onChange={(event) => setOrganizationName(event.target.value)} helperText="Leave blank for the default price" />
          <TextField {...text} fullWidth label="Rate" type="number" value={ratePrice} onChange={(event) => setRatePrice(event.target.value)} />
          <TextField {...text} fullWidth label="Effective from" type="date" value={effectiveFrom} onChange={(event) => setEffectiveFrom(event.target.value)} InputLabelProps={{ shrink: true }} />
          <TextField {...text} fullWidth label="Effective to" type="date" value={effectiveTo} onChange={(event) => setEffectiveTo(event.target.value)} InputLabelProps={{ shrink: true }} />
        </Pop>
      )}
    </Page>
  );
}