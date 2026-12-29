import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  FormControlLabel,
  Grid,
  MenuItem,
  Stack,
  Tooltip,
  IconButton,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import CloseIcon from '@mui/icons-material/Close';
import TuneIcon from '@mui/icons-material/Tune';
import { useToast } from '../../../../shared/hooks/useToast';
import { readApiError } from '../../../../shared/services/apiError';
import { diagnosticTestService } from '../../services/diagnosticTestService';
import type { MasterValue } from '../../services/diagnosticTestService';
import type {  DiagnosticTest,  TestCategory, SampleType,} from '../../types/lab.types';
import { MasterType } from '../../types/lab.types';
import { actionSx, btn, Grid as TestGrid, Page } from '../../components/labUi';
import { COLORS, inputSx } from '../../components/pageTheme';
import MasterManager from '../../components/masters/MasterManager';

const testSchema = z.object({
  // code: z.string().trim().min(1, 'Test code is required'),
  name: z.string().trim().min(1, 'Test name is required'),
  shortName: z.string().optional(),
  category: z.string().min(1, 'Category is required'),
  testGroup: z.string().optional(),
  sampleType: z.string().min(1, 'Sample type is required'),
  price: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Enter a valid price'),
  isActive: z.boolean().default(true),
});

type TestFormData = z.infer<typeof testSchema>;
type ApiError = {
  response?: { data?: { message?: string } };
  message?: string;
};

const keys = {
  tests: ['diagnosticTests'],
  masterValues: (masterKey: string) => ['diagnosticMasterValues', masterKey],
};

export default function TestMaster() {
  const [openTestDialog, setOpenTestDialog] = useState(false);
  const [openMasterDialog, setOpenMasterDialog] = useState(false);
  const [editingTest, setEditingTest] = useState<DiagnosticTest | null>(null);


  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<TestFormData>({
    resolver: zodResolver(testSchema),
    defaultValues: {
      // code: '',
      name: '',
      shortName: '',
      category: '',
      testGroup: '',
      sampleType: '',
      price: '',
      isActive: true,
    },
  });

  const { data: tests = [], isLoading, isError, error } = useQuery<DiagnosticTest[]>({
    queryKey: keys.tests,
    queryFn: () => diagnosticTestService.list(),
    staleTime: 120000,
  });

  // Dropdown values for the Add/Edit Test form.
  const { data: categoryValues = [] } = useQuery<MasterValue[]>({
    queryKey: keys.masterValues(MasterType.TEST_CATEGORY),
    queryFn: () => diagnosticTestService.listMasterValues(MasterType.TEST_CATEGORY),
  });

  const { data: sampleTypeValues = [] } = useQuery<MasterValue[]>({
    queryKey: keys.masterValues(MasterType.SAMPLE_TYPE),
    queryFn: () => diagnosticTestService.listMasterValues(MasterType.SAMPLE_TYPE),
  });


  const saveTestMutation = useMutation({
    mutationFn: (data: TestFormData) => {
      const payload = {
        // code: data.code.trim(),
        name: data.name.trim(),
        shortName: data.shortName?.trim() || '',
        category: data.category as TestCategory,
        testGroup: data.testGroup?.trim() || '',
        sampleType: data.sampleType as SampleType,
        price: Number(data.price),
        isActive: data.isActive,
      };
      return editingTest
        ? diagnosticTestService.update(editingTest.id, payload)
        : diagnosticTestService.create(payload);
    },
    onSuccess: () => {
      showToast(editingTest ? 'Test updated' : 'Test added', 'success');
      queryClient.invalidateQueries({ queryKey: keys.tests });
      setOpenTestDialog(false);
      setEditingTest(null);
      reset();
    },
    onError: (err: ApiError) =>
      showToast(readApiError(err, 'Unable to save test'), 'error'),
  });

  const deleteTestMutation = useMutation({
    mutationFn: (id: number) => diagnosticTestService.remove(id),
    onSuccess: () => {
      showToast('Test deleted', 'success');
      queryClient.invalidateQueries({ queryKey: keys.tests });
    },
    onError: (err: ApiError) =>
      showToast(readApiError(err, 'Unable to delete test'), 'error'),
  });


  const openAddTest = () => {
    setEditingTest(null);
    reset({
      // code: '',
      name: '',
      shortName: '',
      category: '',
      testGroup: '',
      sampleType: '',
      price: '',
      isActive: true,
    });
    setOpenTestDialog(true);
  };

  const openEditTest = (test: DiagnosticTest) => {
    setEditingTest(test);
    reset({
      // code: test.code,
      name: test.name,
      shortName: test.shortName || '',
      category: String(test.category),
      testGroup: test.testGroup || '',
      sampleType: String(test.sampleType),
      price: String(test.price),
      isActive: test.isActive,
    });
    setOpenTestDialog(true);
  };

  const onSubmitTest = (data: TestFormData) => saveTestMutation.mutate(data);

  return (
    <Page title="Test Master" subtitle="Manage diagnostic tests and configurable dropdown masters" badge={`${tests.length} tests`}
      error={isError ? readApiError(error, 'Unable to load tests.') : ''} done="" onDone={() => {}}
      actions={
        <>
          <Button variant="outlined" startIcon={<TuneIcon />} onClick={() => setOpenMasterDialog(true)} sx={{ ...btn, bgcolor: '#fff' }}>Manage Masters</Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openAddTest} sx={btn}>Add Test</Button>
        </>
      }>
      <TestGrid rows={tests} loading={isLoading} searchLabel="Search code, test name, category..."
        heads={['Test Name', 'Category', 'Sample Type', 'Price (₹)', 'Status', 'Actions']}
        words={(test) => [test.code, test.name, test.shortName, String(test.category), String(test.sampleType)]}
        cells={(test) => [
          <><b>{test.name}</b>{test.shortName && <Typography variant="caption" display="block" color={COLORS.muted}>{test.shortName}</Typography>}</>,
          test.category,
          test.sampleType,
          Number(test.price).toFixed(2),
          <Chip size="small" label={test.isActive ? 'Active' : 'Inactive'} sx={{ fontWeight: 700, color: test.isActive ? '#16A36A' : COLORS.muted, bgcolor: test.isActive ? '#EAF8F1' : '#F1F3F6' }} />,
          <Stack direction="row" spacing={1} alignItems="center">
            <Button size="small" sx={actionSx} startIcon={<EditIcon />} onClick={() => openEditTest(test)}>Edit</Button>
            <Tooltip title="Delete">
              <IconButton size="small" aria-label="Delete test" disabled={deleteTestMutation.isPending} sx={{ color: '#E05252', bgcolor: '#FFF0F0' }}
                onClick={() => { if (window.confirm(`Delete ${test.name}?`)) deleteTestMutation.mutate(test.id); }}>
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>,
        ]} />

      {/* ADD / EDIT TEST DIALOG */}
      <Dialog open={openTestDialog} onClose={() => setOpenTestDialog(false)} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: '10px', overflow: 'hidden' } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 4, py: 2.5, color: '#fff', bgcolor: COLORS.navy }}>
          <Typography fontSize={22} fontWeight={800}>{editingTest ? 'Edit Test' : 'Add Test Master'}</Typography>
          <IconButton aria-label="Close" onClick={() => setOpenTestDialog(false)} sx={{ color: '#fff' }}><CloseIcon /></IconButton>
        </Stack>
        <DialogContent sx={{ px: 4, py: 0, bgcolor: '#F5F8FD' }}>
          <Box component="form" id="test-form" onSubmit={handleSubmit(onSubmitTest)} sx={{ py: 3, '& .MuiOutlinedInput-root': { bgcolor: '#fff', minHeight: 48 } }}>
            <Grid container spacing={2.5}>
              {/* <Grid item xs={12} sm={6}><TextField size="small" sx={inputSx} fullWidth label="Test Code" required {...register('code')} error={!!errors.code} helperText={errors.code?.message} /></Grid> */}
              <Grid item xs={12} sm={6}><TextField size="small" sx={inputSx} fullWidth label="Test Name" required {...register('name')} error={!!errors.name} helperText={errors.name?.message} /></Grid>
              <Grid item xs={12} sm={6}><TextField size="small" sx={inputSx} fullWidth label="Short Name" {...register('shortName')} /></Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  size="small" sx={inputSx} fullWidth select label="Category" required value={watch('category')}
                  onChange={(event) => setValue('category', event.target.value, { shouldValidate: true })}
                  error={!!errors.category} helperText={errors.category?.message}
                >
                  {categoryValues.filter((item) => item.isActive).map((item) => <MenuItem key={item.id} value={item.name}>{item.name}</MenuItem>)}
                  {categoryValues.length === 0 && <MenuItem disabled value="">Add category values in Manage Masters</MenuItem>}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  size="small" sx={inputSx} fullWidth select label="Sample Type" required value={watch('sampleType')}
                  onChange={(event) => setValue('sampleType', event.target.value, { shouldValidate: true })}
                  error={!!errors.sampleType} helperText={errors.sampleType?.message}
                >
                  {sampleTypeValues.filter((item) => item.isActive).map((item) => <MenuItem key={item.id} value={item.name}>{item.name}</MenuItem>)}
                  {sampleTypeValues.length === 0 && <MenuItem disabled value="">Add sample type values in Manage Masters</MenuItem>}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}><TextField size="small" sx={inputSx} fullWidth label="Test Group" {...register('testGroup')} /></Grid>
              <Grid item xs={12} sm={6}><TextField size="small" sx={inputSx} fullWidth label="Price (₹)" required {...register('price')} error={!!errors.price} helperText={errors.price?.message} /></Grid>
              <Grid item xs={12}><FormControlLabel control={<Switch checked={watch('isActive')} onChange={(event) => setValue('isActive', event.target.checked)} />} label="Active" /></Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 4, py: 2, gap: 0.5, borderTop: '1px solid #E6EDF6' }}>
          <Button variant="outlined" sx={{ ...btn, px: 3 }} onClick={() => setOpenTestDialog(false)}>Cancel</Button>
          <Button type="submit" form="test-form" variant="contained" sx={{ ...btn, px: 5 }} disabled={saveTestMutation.isPending}>
            {saveTestMutation.isPending ? 'Saving...' : editingTest ? 'Update Test' : 'Save Test'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Manage Master logic and UI are isolated in reusable components. */}
      <Dialog open={openMasterDialog} onClose={() => setOpenMasterDialog(false)} maxWidth="lg" fullWidth PaperProps={{ sx: { borderRadius: '10px', overflow: 'hidden' } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 4, py: 2.5, color: '#fff', bgcolor: COLORS.navy }}>
          <Typography fontSize={22} fontWeight={800}>Manage Masters</Typography>
          <IconButton aria-label="Close" onClick={() => setOpenMasterDialog(false)} sx={{ color: '#fff' }}><CloseIcon /></IconButton>
        </Stack>
        <DialogContent sx={{ px: 4, pt: '24px !important', bgcolor: '#F5F8FD' }}>
          <MasterManager />
        </DialogContent>
        <DialogActions sx={{ px: 4, py: 2, gap: 0.5, borderTop: '1px solid #E6EDF6' }}>
          <Button variant="outlined" sx={{ ...btn, px: 3 }} onClick={() => setOpenMasterDialog(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Page>
  );
}