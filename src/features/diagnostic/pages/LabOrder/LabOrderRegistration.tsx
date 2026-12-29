import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { patientService } from '../../services/patientService';
import type { Uhid } from '../../../patients/types/uhid.types';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert, Autocomplete, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, Grid,
  MenuItem, Paper, Stack, TextField, Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { labOrderService } from '../../services/labOrderService';
import { diagnosticTestService } from '../../services/diagnosticTestService';
import { diagnosticPackageService, type DiagnosticPackage } from '../../services/diagnosticPackageService';
import { useToast } from '../../../../shared/hooks/useToast';
import { useAppContextStore } from '../../../context/store/appContextStore';
import { usePatientSearch } from '../../hooks/usePatientSearch';
import { readApiError, readApiFieldErrors } from '../../../../shared/services/apiError';
import type { DiagnosticTest, LabOrder, LabOrderRequest, Patient } from '../../types/lab.types';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AssignmentIcon from '@mui/icons-material/AssignmentOutlined';
import PersonSearchIcon from '@mui/icons-material/PersonSearchOutlined';
import ScienceIcon from '@mui/icons-material/ScienceOutlined';
import ReceiptIcon from '@mui/icons-material/ReceiptLongOutlined';
import { COLORS, inputSx, PageHeader, FormSection } from '../../components/pageTheme';

const orderObject = z.object({
  patientUhid: z.string().min(1, 'Patient UHID required'),
  doctorName: z.string().optional(),
  priority: z.enum(['NORMAL', 'STAT', 'URGENT']),
  paymentMode: z.enum(['CASH', 'CARD', 'CREDIT_REGISTRATION', 'CREDIT_ORGANIZATION']),
  visitNumber: z.string().optional(),
  payerOrganization: z.string().optional(),
  tests: z.array(z.string()),
  packages: z.array(z.string()),
  remarks: z.string().optional(),
});

const orderSchema = orderObject.refine((data) => data.tests.length > 0 || data.packages.length > 0, {
  message: 'Select at least one test or package',
  path: ['tests'],
});

type OrderFormData = z.infer<typeof orderSchema>;

const EMPTY_ORDER: OrderFormData = { patientUhid: '', doctorName: '', priority: 'NORMAL', paymentMode: 'CASH', tests: [], packages: [], visitNumber: '', payerOrganization: '', remarks: '' };

// Returns the lab record for a hospital UHID patient, registering one only if none exists.
async function ensureLabPatient(source: Uhid, siteId: string, financialYear?: string): Promise<Patient> {
  try {
    const found = await patientService.getByUhid(source.uhidNumber);
    if (found) return found;
  } catch (err) {
    const status = (err as { response?: { status?: number } }).response?.status;
    if (status !== 404 && status !== 400) throw err;
  }
  // Avoid a duplicate if this patient was already registered in the lab under another UHID.
  const matches = await patientService.search(source.mobile);
  const same = matches.find((p) => p.mobile === source.mobile && p.firstName.trim().toLowerCase() === source.firstName.trim().toLowerCase());
  if (same) return same;

  const payload = {
    uhid: source.uhidNumber,
    siteId,
    financialYear,
    firstName: source.firstName,
    lastName: source.lastName,
    gender: source.gender,
    dob: source.dob,
    mobile: source.mobile,
    email: source.email,
    address: source.address,
    city: source.city,
    state: source.state,
    pincode: source.pincode,
    patientType: 'OPD' as const,
  };
  return patientService.register(payload);
}

export default function LabOrderRegistration() {
  const location = useLocation();
  const navigate = useNavigate();
  const [fromUhid] = useState<Uhid | undefined>(() => (location.state as { uhidPatient?: Uhid } | null)?.uhidPatient);
  const [patientQuery, setPatientQuery] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(() => fromUhid ? {
    id: 0, uhid: fromUhid.uhidNumber, firstName: fromUhid.firstName, lastName: fromUhid.lastName,
    gender: fromUhid.gender, mobile: fromUhid.mobile, patientType: 'OPD',
  } : null);
  const [success, setSuccess] = useState<LabOrder | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const selectedSite = useAppContextStore((state) => state.selectedSite);
  const financialYear = useAppContextStore((state) => state.financialYear);

  const { data: patientOptions = [], isFetching: isSearchingPatients } = usePatientSearch(patientQuery);
  const { data: testCatalogue = [] } = useQuery<DiagnosticTest[]>({
    queryKey: ['diagnosticTests'],
    queryFn: () => diagnosticTestService.list(),
    staleTime: 5 * 60 * 1000,
  });
  const { data: packageCatalogue = [] } = useQuery<DiagnosticPackage[]>({
    queryKey: ['diagnosticPackages'],
    queryFn: () => diagnosticPackageService.list(),
    staleTime: 5 * 60 * 1000,
  });

  const { register, control, reset, clearErrors, handleSubmit, setValue, setError, watch, formState: { errors } } = useForm<OrderFormData>({
    resolver: zodResolver(orderSchema),
    defaultValues: { ...EMPTY_ORDER, patientUhid: fromUhid?.uhidNumber ?? '' },
  });

  const mutation = useMutation({
    mutationFn: async (data: OrderFormData) => {
      let patientUhid = data.patientUhid;
      if (fromUhid && patientUhid === fromUhid.uhidNumber) {
        const labPatient = await ensureLabPatient(fromUhid, selectedSite?.id ?? '', financialYear ?? undefined);
        patientUhid = labPatient.uhid;
      }
      const payload: LabOrderRequest = {
        siteId: selectedSite?.id ?? '',
        financialYear: financialYear ?? undefined,
        patientUhid,
        doctorName: data.doctorName,
        priority: data.priority,
        paymentMode: data.paymentMode,
        visitNumber: data.visitNumber,
        payerOrganization: data.payerOrganization,
        tests: data.tests,
        packages: data.packages,
        remarks: data.remarks,
      };
      return labOrderService.create(payload);
    },
    onSuccess: (data) => {
      showToast(`Order created: ${data.orderNumber}`, 'success');
      queryClient.invalidateQueries({ queryKey: ['labOrders'] });
      setSuccess(data);
      setPageError(null);
      resetForm();
      navigate(location.pathname, { replace: true, state: null });
    },
    onError: (err: unknown) => {
      Object.entries(readApiFieldErrors(err)).forEach(([field, message]) => {
        if (field in orderObject.shape) setError(field as keyof OrderFormData, { message });
      });
      setPageError(readApiError(err, 'Failed to create the lab order'));
      showToast(readApiError(err, 'Failed to create the lab order'), 'error');
    },
  });

  const activeTests = watch('tests');
  const activePackages = watch('packages');
  const selectedPackageRows = packageCatalogue.filter((panel) => activePackages.includes(panel.code));
  const coveredCodes = new Set(selectedPackageRows.flatMap((panel) => panel.tests.map((test) => test.code)));
  const totalAmount = activeTests.reduce((sum, code) => {
    if (coveredCodes.has(code)) return sum;
    const test = testCatalogue.find((item) => item.code === code);
    return sum + (test?.price || 0);
  }, 0) + selectedPackageRows.reduce((sum, panel) => sum + Number(panel.price || 0), 0);

  const onSubmit = (data: OrderFormData) => {
    if (!selectedSite) {
      showToast('Select a hospital site before creating an order', 'error');
      return;
    }
    setPageError(null);
    mutation.mutate(data);
  };

  function resetForm() {
    reset(EMPTY_ORDER);
    setSelectedPatient(null);
    setPatientQuery('');
  }

  const blockEnterSubmit = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault();
  };

  const field = (name: 'doctorName' | 'visitNumber' | 'payerOrganization' | 'remarks', hint?: string) => {
    const { ref, ...registration } = register(name);
    return {
      ...registration,
      inputRef: ref,
      fullWidth: true,
      size: 'small' as const,
      error: !!errors[name],
      helperText: errors[name]?.message || hint,
      sx: inputSx,
    };
  };

  const selectField = (name: 'priority' | 'paymentMode', label: string, options: [string, string][]) => (
    <Controller
      name={name}
      control={control}
      render={({ field: f }) => (
        <TextField {...f} inputRef={f.ref} select fullWidth size="small" label={label} error={!!errors[name]} helperText={errors[name]?.message} sx={inputSx}>
          {options.map(([value, text]) => <MenuItem key={value} value={value}>{text}</MenuItem>)}
        </TextField>
      )}
    />
  );

  const summary: [string, string][] = [
    ['Patient', watch('patientUhid') || 'Not selected'],
    ['Doctor', watch('doctorName') || 'Not assigned'],
    ['Priority', watch('priority')],
    ['Payment mode', watch('paymentMode')],
    ['Tests', String(activeTests.length)],
    ['Packages', selectedPackageRows.map((panel) => panel.name).join(', ') || 'None'],
  ];

  return (
    <Box sx={{ width: '100%', minHeight: '100%', p: { xs: 1.5, md: 2.5 }, boxSizing: 'border-box', backgroundColor: COLORS.background }}>
      <PageHeader title="Lab Order Registration" subtitle="Create a lab order for a registered patient" badge="New Order" />

      <Paper elevation={0} sx={{ p: { xs: 1.5, md: 3 }, border: `1px solid ${COLORS.border}`, borderRadius: 3, backgroundColor: COLORS.surface }}>
        {!selectedSite && (
          <Alert severity="warning" sx={{ mb: 2.5, borderRadius: 2 }}>No hospital site selected — the order cannot be created.</Alert>
        )}

        {pageError && (
          <Alert severity="error" onClose={() => setPageError(null)} sx={{ mb: 2.5, borderRadius: 2 }}>{pageError}</Alert>
        )}

        <Box component="form" noValidate onSubmit={handleSubmit(onSubmit)} onKeyDown={blockEnterSubmit}>
          <FormSection title="Patient" subtitle="Find the patient for this order" icon={<PersonSearchIcon />}>
            <Grid item xs={12}>
              <Autocomplete
                options={selectedPatient && !patientOptions.some((p) => p.uhid === selectedPatient.uhid) ? [selectedPatient, ...patientOptions] : patientOptions}
                value={selectedPatient}
                loading={isSearchingPatients}
                getOptionLabel={(option) => `${option.uhid} — ${option.firstName} ${option.lastName || ''}`.trim()}
                isOptionEqualToValue={(option, value) => option.uhid === value.uhid}
                onInputChange={(_, value) => setPatientQuery(value)}
                onChange={(_, value) => {
                  setSelectedPatient(value);
                  setValue('patientUhid', value?.uhid || '', { shouldValidate: true });
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    size="small"
                    sx={inputSx}
                    label="Search Patient by UHID / Name / Mobile"
                    error={!!errors.patientUhid}
                    helperText={errors.patientUhid?.message || 'Type at least 2 characters to search'}
                  />
                )}
              />
            </Grid>
          </FormSection>

          <FormSection title="Order Details" subtitle="Doctor, priority and payment" icon={<AssignmentIcon />}>
            <Grid item xs={12} sm={4}><TextField {...field('doctorName')} label="Doctor Name" /></Grid>
            <Grid item xs={12} sm={4}>{selectField('priority', 'Priority', [['NORMAL', 'Normal'], ['STAT', 'STAT'], ['URGENT', 'Urgent']])}</Grid>
            <Grid item xs={12} sm={4}>{selectField('paymentMode', 'Payment Mode', [['CASH', 'Cash'], ['CARD', 'Card'], ['CREDIT_REGISTRATION', 'Credit to registration'], ['CREDIT_ORGANIZATION', 'Credit to organization']])}</Grid>
            <Grid item xs={12} sm={6}><TextField {...field('visitNumber', 'Required for credit to registration')} label="Visit Number" /></Grid>
            <Grid item xs={12} sm={6}><TextField {...field('payerOrganization', 'Required for a TPA patient')} label="Organization" /></Grid>
          </FormSection>

          <FormSection title="Tests and Packages" subtitle="Select at least one test or package" icon={<ScienceIcon />}>
            <Grid item xs={12}>
              <Autocomplete
                multiple
                options={packageCatalogue.filter((panel) => panel.isActive)}
                value={packageCatalogue.filter((panel) => activePackages.includes(panel.code))}
                getOptionLabel={(option) => `${option.name} (${option.nature}) - ₹${option.price}`}
                isOptionEqualToValue={(option, value) => option.code === value.code}
                onChange={(_, value) => {
                  setValue('packages', value.map((panel) => panel.code), { shouldValidate: true });
                  if (value.length) clearErrors('tests');
                }}
                renderInput={(params) => <TextField {...params} size="small" sx={inputSx} label="Package / Panel" helperText="Charged once. Member tests are included." />}
              />
            </Grid>
            <Grid item xs={12}>
              <Autocomplete
                multiple
                options={testCatalogue.filter((test) => test.isActive)}
                value={testCatalogue.filter((test) => activeTests.includes(test.code))}
                getOptionLabel={(option) => `${option.name} (${option.category}) - ₹${option.price}`}
                isOptionEqualToValue={(option, value) => option.code === value.code}
                onChange={(_, value) => setValue('tests', value.map((test) => test.code), { shouldValidate: true })}
                renderInput={(params) => <TextField {...params} size="small" sx={inputSx} label="Select Tests" error={!!errors.tests} helperText={errors.tests?.message} />}
                renderTags={(values, getTagProps) => values.map((option, index) => {
                  const { key, ...tagProps } = getTagProps({ index });
                  return <Chip key={key} size="small" label={`${option.name} - ₹${option.price}`} {...tagProps} sx={{ bgcolor: '#EDF4FF', color: COLORS.primary, fontWeight: 600 }} />;
                })}
              />
            </Grid>
            <Grid item xs={12}><TextField {...field('remarks')} multiline rows={2} label="Remarks" /></Grid>
          </FormSection>

          <FormSection title="Order Summary" subtitle="Check before creating the order" icon={<ReceiptIcon />}>
            {summary.map(([label, value]) => (
              <Grid item xs={6} md={4} key={label}>
                <Typography variant="caption" color={COLORS.muted}>{label}</Typography>
                <Typography variant="body2" fontWeight={700} color={COLORS.text}>{value}</Typography>
              </Grid>
            ))}
            <Grid item xs={12}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 2, borderRadius: 2, backgroundColor: '#F3F7FF' }}>
                <Typography fontWeight={700} color={COLORS.navy}>Total</Typography>
                <Typography variant="h6" fontWeight={800} color={COLORS.primary}>₹{totalAmount.toFixed(2)}</Typography>
              </Stack>
            </Grid>
          </FormSection>

          <Stack direction={{ xs: 'column-reverse', sm: 'row' }} justifyContent="flex-end" spacing={1.5} sx={{ pt: 2, borderTop: `1px solid ${COLORS.border}` }}>
            <Button
              type="button"
              variant="outlined"
              color="inherit"
              disabled={mutation.isPending}
              onClick={() => { resetForm(); setPageError(null); }}
              sx={{ minWidth: 120, borderRadius: 2, textTransform: 'none' }}
            >
              Reset
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={mutation.isPending}
              startIcon={mutation.isPending ? <CircularProgress size={18} color="inherit" /> : <AssignmentIcon />}
              sx={{ minWidth: 180, borderRadius: 2, py: 1, fontWeight: 700, textTransform: 'none', backgroundColor: COLORS.primary, boxShadow: 'none', '&:hover': { backgroundColor: '#2169DB', boxShadow: 'none' } }}
            >
              {mutation.isPending ? 'Creating...' : 'Create Order'}
            </Button>
          </Stack>
        </Box>
      </Paper>

      <Dialog open={!!success} onClose={() => setSuccess(null)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3, p: 1 } }}>
        <DialogContent sx={{ textAlign: 'center', pt: 4 }}>
          <CheckCircleIcon sx={{ fontSize: 68, color: '#16A36A', mb: 1.5 }} />
          <Typography variant="h5" fontWeight={750} color={COLORS.navy}>Order Created!</Typography>
          <Typography variant="body2" color={COLORS.muted} sx={{ mt: 1 }}>Lab order created successfully.</Typography>
          <Box sx={{ mt: 2.5, p: 2, borderRadius: 2, backgroundColor: '#F3F7FF' }}>
            <Typography variant="caption" color={COLORS.muted}>Order Number</Typography>
            <Typography variant="h6" fontWeight={750} color={COLORS.primary}>{success?.orderNumber}</Typography>
            <Typography variant="body2" color={COLORS.text}>{success?.patientName || success?.patientUhid}</Typography>
          </Box>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'center', pb: 3 }}>
          <Button variant="contained" onClick={() => setSuccess(null)} sx={{ minWidth: 120, borderRadius: 2, textTransform: 'none' }}>Done</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}