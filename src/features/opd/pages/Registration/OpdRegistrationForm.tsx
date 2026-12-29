import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  CircularProgress,
  Grid,
  MenuItem,
  Paper,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import AppRegistrationRoundedIcon from '@mui/icons-material/AppRegistrationRounded';
import { useAppContextStore } from '../../../context/store/appContextStore';
import { useToast } from '../../../../shared/hooks/useToast';
import { useUhidSearch } from '../../hooks/useUhid';
import { useCreateOpdRegistration } from '../../hooks/useOpdRegistration';
import PatientIdentityCard from './components/PatientIdentityCard';
import OrganizationAutocomplete from './components/OrganizationAutocomplete';
import {
  genderOptions,
  patientClassOptions,
  paymentModeOptions,
  priorityOptions,
  referredTypeOptions,
  registrationCategoryOptions,
} from '../../constants/registrationOptions';
import type { OpdRegistrationRequest, OrganizationResponse, UhidResponse } from '../../types/registration.types';

const opdSchema = z
  .object({
    registrationCategory: z.enum(['OPD', 'EMERGENCY_OPD', 'DAY_CARE_CONSULTATION', 'OPD_PACKAGE_BILLING', 'OPD_OPENING_BILL_ENTRY']),
    voucherType: z.string().optional(),
    consultantName: z.string().optional(),
    departmentCode: z.string().optional(),
    priceListNature: z.string().min(1, 'Price-list nature is required'),
    serviceDescription: z.string().optional(),
    consultationFee: z.coerce.number().optional(),
    patientClass: z.string().optional(),
    referredBy: z.string().min(1, 'Referred by is required'),
    referredType: z.string().optional(),
    priority: z.enum(['ROUTINE', 'EMERGENCY', 'VIP']).default('ROUTINE'),
    presentingComplaints: z.string().optional(),
    tpaHolderName: z.string().optional(),
    tpaPolicyNumber: z.string().optional(),
    tpaRelationship: z.string().optional(),
    discountAmount: z.coerce.number().optional(),
    discountPercent: z.coerce.number().optional(),
    discountReason: z.string().optional(),
    discountGivenBy: z.string().optional(),
    paymentMode: z.string().optional(),
    oldRegistrationNumber: z.string().optional(),
    // Inline new-patient fields (used only when patientMode === 'new')
    newFirstName: z.string().optional(),
    newLastName: z.string().optional(),
    newGender: z.string().optional(),
    newMobile: z.string().optional(),
    newDob: z.string().optional(),
  })
  .refine(
    (data) => {
      const hasDiscount = (data.discountAmount ?? 0) > 0 || (data.discountPercent ?? 0) > 0;
      return !hasDiscount || !!data.discountReason;
    },
    { message: 'Discount reason is required whenever a discount is applied', path: ['discountReason'] },
  );

type OpdFormData = z.infer<typeof opdSchema>;
type ApiError = { response?: { data?: { message?: string } } };
type PatientMode = 'existing' | 'new' | 'followup';

export default function OpdRegistrationForm() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const selectedSite = useAppContextStore((state) => state.selectedSite);
  const financialYear = useAppContextStore((state) => state.financialYear);

  const [patientMode, setPatientMode] = useState<PatientMode>('existing');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<UhidResponse | null>(null);
  const [organization, setOrganization] = useState<OrganizationResponse | null>(null);
  const [organizationError, setOrganizationError] = useState(false);
  const [patientError, setPatientError] = useState(false);
  const [successRegistration, setSuccessRegistration] = useState<{ registrationNumber: string } | null>(null);

  const { data: searchResults, isFetching: isSearching } = useUhidSearch(selectedSite?.id ?? '', searchQuery);
  const createMutation = useCreateOpdRegistration();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<OpdFormData>({
    resolver: zodResolver(opdSchema),
    defaultValues: { registrationCategory: 'OPD', priority: 'ROUTINE', newGender: 'MALE' },
  });

  const isTpaOrg = organization?.isTpa ?? false;

  const onSubmit = async (formData: OpdFormData) => {
    if (!organization) {
      setOrganizationError(true);
      return;
    }
    if (!selectedSite || !financialYear) {
      showToast('Select a site and financial year first', 'error');
      return;
    }
    if (patientMode === 'existing' && !selectedPatient) {
      setPatientError(true);
      return;
    }
    if (patientMode === 'new' && (!formData.newFirstName || !formData.newMobile || !formData.newGender)) {
      setPatientError(true);
      return;
    }
    setOrganizationError(false);
    setPatientError(false);

    const payload: OpdRegistrationRequest = {
      siteId: selectedSite.id,
      financialYear,
      registrationCategory: formData.registrationCategory,
      voucherType: formData.voucherType,
      consultantName: formData.consultantName,
      departmentCode: formData.departmentCode,
      priceListNature: formData.priceListNature,
      serviceDescription: formData.serviceDescription,
      consultationFee: formData.consultationFee,
      patientClass: formData.patientClass as OpdRegistrationRequest['patientClass'],
      referredBy: formData.referredBy,
      referredType: formData.referredType as OpdRegistrationRequest['referredType'],
      priority: formData.priority,
      presentingComplaints: formData.presentingComplaints,
      organizationId: organization.id,
      tpaHolderName: formData.tpaHolderName,
      tpaPolicyNumber: formData.tpaPolicyNumber,
      tpaRelationship: formData.tpaRelationship,
      discountAmount: formData.discountAmount,
      discountPercent: formData.discountPercent,
      discountReason: formData.discountReason,
      discountGivenBy: formData.discountGivenBy,
      paymentMode: formData.paymentMode as OpdRegistrationRequest['paymentMode'],
      oldRegistrationNumber: patientMode === 'followup' ? formData.oldRegistrationNumber : undefined,
    };

    if (patientMode === 'existing' && selectedPatient) {
      payload.uhidId = selectedPatient.id;
    } else if (patientMode === 'new') {
      payload.newPatient = {
        siteId: selectedSite.id,
        financialYear,
        firstName: formData.newFirstName!,
        lastName: formData.newLastName,
        gender: formData.newGender as UhidResponse['gender'],
        mobile: formData.newMobile!,
        dob: formData.newDob,
        organizationId: organization.id,
      };
    } else if (patientMode === 'followup' && selectedPatient) {
      payload.uhidId = selectedPatient.id;
    }

    try {
      const created = await createMutation.mutateAsync(payload);
      setSuccessRegistration({ registrationNumber: created.registrationNumber });
    } catch (err) {
      showToast((err as ApiError).response?.data?.message || 'Registration failed', 'error');
    }
  };

  if (successRegistration) {
    return (
      <Paper sx={{ p: 4, m: 3, textAlign: 'center', borderRadius: 3, border: '2px solid #16a34a' }}>
        <CheckCircleRoundedIcon sx={{ fontSize: 80, color: '#16a34a', mb: 2 }} />
        <Typography variant="h5" fontWeight={700}>
          OPD Registration Created
        </Typography>
        <Typography variant="body1" sx={{ mt: 1 }}>
          Registration Number: <strong>{successRegistration.registrationNumber}</strong>
        </Typography>
        <Stack direction="row" spacing={2} justifyContent="center" sx={{ mt: 3 }}>
          <Button variant="outlined" onClick={() => navigate('/opd/registration')}>
            Back to Registration
          </Button>
          <Button variant="contained" onClick={() => window.location.reload()}>
            New Registration
          </Button>
        </Stack>
      </Paper>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1 }}>
        <AppRegistrationRoundedIcon sx={{ color: '#2f80ff' }} />
        <Typography variant="h4" fontWeight={700}>
          New OPD Registration
        </Typography>
      </Stack>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Register a patient for a consultation visit.
      </Typography>

      <form onSubmit={handleSubmit(onSubmit)}>
        <Accordion defaultExpanded sx={{ mb: 2, borderRadius: 2, '&:before': { display: 'none' } }} variant="outlined">
          <AccordionSummary expandIcon={<ExpandMoreRoundedIcon />}>
            <Typography variant="subtitle1" fontWeight={700}>
              Patient Identity
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <ToggleButtonGroup
              value={patientMode}
              exclusive
              onChange={(_event, value) => {
                if (value) {
                  setPatientMode(value);
                  setSelectedPatient(null);
                  setPatientError(false);
                }
              }}
              sx={{ mb: 2 }}
              size="small"
            >
              <ToggleButton value="existing">Existing Patient</ToggleButton>
              <ToggleButton value="new">New Patient</ToggleButton>
              <ToggleButton value="followup">Follow-up Visit</ToggleButton>
            </ToggleButtonGroup>

            {patientMode === 'existing' && (
              <>
                <TextField
                  fullWidth
                  placeholder="Search by name, mobile, or UHID"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  sx={{ mb: 2, maxWidth: 480 }}
                />
                {isSearching && <CircularProgress size={20} />}
                {selectedPatient ? (
                  <PatientIdentityCard patient={selectedPatient} />
                ) : (
                  <Stack spacing={1}>
                    {searchResults?.content.slice(0, 5).map((patient) => (
                      <PatientIdentityCard key={patient.id} patient={patient} onClick={() => setSelectedPatient(patient)} />
                    ))}
                  </Stack>
                )}
                {patientError && <Alert severity="error" sx={{ mt: 1 }}>Select a patient to continue</Alert>}
              </>
            )}

            {patientMode === 'new' && (
              <Grid container spacing={2}>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth label="First Name" required {...register('newFirstName')} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth label="Last Name" {...register('newLastName')} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth select label="Gender" required {...register('newGender')}>
                    {genderOptions.map((option) => (
                      <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth label="Mobile" required {...register('newMobile')} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth type="date" label="Date of Birth" InputLabelProps={{ shrink: true }} {...register('newDob')} />
                </Grid>
                {patientError && (
                  <Grid item xs={12}>
                    <Alert severity="error">First name, gender, and mobile are required for a new patient</Alert>
                  </Grid>
                )}
                <Grid item xs={12}>
                  <Alert severity="info">
                    A full UHID with complete identity details can be added later from Patient File.
                  </Alert>
                </Grid>
              </Grid>
            )}

            {patientMode === 'followup' && (
              <>
                <TextField fullWidth label="Old Registration No." sx={{ mb: 2, maxWidth: 320 }} {...register('oldRegistrationNumber')} />
                <TextField
                  fullWidth
                  placeholder="Search patient by name, mobile, or UHID"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  sx={{ mb: 2, maxWidth: 480 }}
                />
                {selectedPatient ? (
                  <PatientIdentityCard patient={selectedPatient} />
                ) : (
                  <Stack spacing={1}>
                    {searchResults?.content.slice(0, 5).map((patient) => (
                      <PatientIdentityCard key={patient.id} patient={patient} onClick={() => setSelectedPatient(patient)} />
                    ))}
                  </Stack>
                )}
                {patientError && <Alert severity="error" sx={{ mt: 1 }}>Select the patient for this follow-up visit</Alert>}
              </>
            )}
          </AccordionDetails>
        </Accordion>

        <Accordion defaultExpanded sx={{ mb: 2, borderRadius: 2, '&:before': { display: 'none' } }} variant="outlined">
          <AccordionSummary expandIcon={<ExpandMoreRoundedIcon />}>
            <Typography variant="subtitle1" fontWeight={700}>
              Visit & Consultant
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth select label="Registration Category" required {...register('registrationCategory')}>
                  {registrationCategoryOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Voucher Type" {...register('voucherType')} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth select label="Priority" {...register('priority')}>
                  {priorityOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Consultant Name" {...register('consultantName')} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Department" {...register('departmentCode')} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Price-list Nature"
                  required
                  {...register('priceListNature')}
                  error={!!errors.priceListNature}
                  helperText={errors.priceListNature?.message}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Service / Consultation" {...register('serviceDescription')} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth type="number" label="Consultation Fee" {...register('consultationFee')} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth select label="Patient Class" {...register('patientClass')}>
                  <MenuItem value="">—</MenuItem>
                  {patientClassOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Referred By"
                  required
                  {...register('referredBy')}
                  error={!!errors.referredBy}
                  helperText={errors.referredBy?.message}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth select label="Referred Type" {...register('referredType')}>
                  <MenuItem value="">—</MenuItem>
                  {referredTypeOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth multiline rows={2} label="Presenting Complaints" {...register('presentingComplaints')} />
              </Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>

        <Accordion defaultExpanded sx={{ mb: 2, borderRadius: 2, '&:before': { display: 'none' } }} variant="outlined">
          <AccordionSummary expandIcon={<ExpandMoreRoundedIcon />}>
            <Typography variant="subtitle1" fontWeight={700}>
              Organization & Discount
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <OrganizationAutocomplete
                  value={organization}
                  onChange={(org) => {
                    setOrganization(org);
                    setOrganizationError(false);
                  }}
                  error={organizationError}
                  helperText={organizationError ? 'Organization/empanelment is required' : undefined}
                />
              </Grid>
              {isTpaOrg && (
                <>
                  <Grid item xs={12} sm={6} />
                  <Grid item xs={12} sm={4}>
                    <TextField fullWidth label="TPA Holder Name" {...register('tpaHolderName')} />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <TextField fullWidth label="TPA Policy Number" {...register('tpaPolicyNumber')} />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <TextField fullWidth label="TPA Relationship" {...register('tpaRelationship')} />
                  </Grid>
                </>
              )}
              <Grid item xs={12} sm={3}>
                <TextField fullWidth type="number" label="Discount Amount" {...register('discountAmount')} />
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField fullWidth type="number" label="Discount %" {...register('discountPercent')} />
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField
                  fullWidth
                  label="Discount Reason"
                  {...register('discountReason')}
                  error={!!errors.discountReason}
                  helperText={errors.discountReason?.message}
                />
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField fullWidth label="Discount Given By" {...register('discountGivenBy')} />
              </Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>

        <Accordion defaultExpanded sx={{ mb: 3, borderRadius: 2, '&:before': { display: 'none' } }} variant="outlined">
          <AccordionSummary expandIcon={<ExpandMoreRoundedIcon />}>
            <Typography variant="subtitle1" fontWeight={700}>
              Payment
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth select label="Payment Mode" {...register('paymentMode')}>
                  <MenuItem value="">—</MenuItem>
                  {paymentModeOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                  ))}
                </TextField>
              </Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
          <Button variant="outlined" onClick={() => navigate('/opd/registration')}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={createMutation.isPending}>
            {createMutation.isPending ? <CircularProgress size={24} /> : 'Register Patient'}
          </Button>
        </Box>
      </form>
    </Box>
  );
}
