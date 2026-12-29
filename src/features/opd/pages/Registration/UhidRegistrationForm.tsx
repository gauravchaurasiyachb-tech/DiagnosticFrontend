import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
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
  Chip,
  CircularProgress,
  FormControlLabel,
  Grid,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import BadgeRoundedIcon from '@mui/icons-material/BadgeRounded';
import { useAppContextStore } from '../../../context/store/appContextStore';
import { useAuthStore } from '../../../auth/store/authStore';
import { UserRole } from '../../../../shared/enums/roles';
import { useToast } from '../../../../shared/hooks/useToast';
import {
  useApproveUhid,
  useCreateUhid,
  useUhidById,
  useUpdateUhid,
} from '../../hooks/useUhid';
import OrganizationAutocomplete from './components/OrganizationAutocomplete';
import {
  bloodGroupOptions,
  genderOptions,
  idProofTypeOptions,
  maritalStatusOptions,
  patientClassOptions,
} from '../../constants/registrationOptions';
import type { OrganizationResponse, UhidRequest } from '../../types/registration.types';
import { readApiError, readApiFieldErrors } from '../../../../shared/services/apiError';

const uhidSchema = z
  .object({
    firstName: z.string().min(1, 'First name is required'),
    lastName: z.string().optional(),
    guardianName: z.string().optional(),
    guardianRelation: z.string().optional(),
    gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
    dob: z.string().optional(),
    ageYears: z.coerce.number().min(0).max(255).optional(),
    ageMonths: z.coerce.number().min(0).max(12).optional(),
    ageDays: z.coerce.number().min(0).max(31).optional(),
    mobile: z.string().regex(/^[0-9]{10}$/, 'Enter a valid 10-digit mobile number'),
    email: z.string().email('Invalid email').optional().or(z.literal('')),
    addressLine: z.string().optional(),
    area: z.string().optional(),
    city: z.string().optional(),
    pincode: z.string().optional(),
    idProofType: z.string().optional(),
    idProofNumber: z.string().optional(),
    occupation: z.string().optional(),
    religion: z.string().optional(),
    caste: z.string().optional(),
    bloodGroup: z.string().optional(),
    maritalStatus: z.string().optional(),
    nationality: z.string().optional(),
    emergencyContactName: z.string().optional(),
    emergencyContactCountryCode: z.string().optional(),
    emergencyContactMobile: z.string().optional(),
    patientClass: z.string().optional(),
    tpaHolderName: z.string().optional(),
    tpaPolicyNumber: z.string().optional(),
    tpaRelationship: z.string().optional(),
    isCommercial: z.boolean().optional(),
    commercialAmount: z.coerce.number().optional(),
  })
  .refine((data) => !!data.dob || (data.ageYears !== undefined && data.ageMonths !== undefined && data.ageDays !== undefined), {
    message: 'Provide a date of birth or Year / Month / Day age',
    path: ['dob'],
  })
  .refine((data) => !!data.idProofType === !!(data.idProofNumber && data.idProofNumber.length > 0), {
    message: 'ID proof type and number must both be provided, or neither',
    path: ['idProofNumber'],
  })
  .refine((data) => data.idProofType !== 'AADHAAR' || /^[0-9]{12}$/.test(data.idProofNumber ?? ''), {
    message: 'Aadhaar number must be exactly 12 digits',
    path: ['idProofNumber'],
  })
  .refine((data) => !!data.emergencyContactCountryCode === !!data.emergencyContactMobile, {
    message: 'Emergency contact country code and mobile must both be provided, or neither',
    path: ['emergencyContactMobile'],
  });

type UhidFormData = z.infer<typeof uhidSchema>;

export default function UhidRegistrationForm() {
  const navigate = useNavigate();
  const { uhidId } = useParams();
  const isEditMode = !!uhidId;
  const { showToast } = useToast();

  const selectedSite = useAppContextStore((state) => state.selectedSite);
  const financialYear = useAppContextStore((state) => state.financialYear);
  const currentUser = useAuthStore((state) => state.user);

  const [organization, setOrganization] = useState<OrganizationResponse | null>(null);
  const [organizationError, setOrganizationError] = useState(false);
  const [successUhidNumber, setSuccessUhidNumber] = useState<string | null>(null);
  const [approvalStatus, setApprovalStatus] = useState<string | null>(null);

  const { data: existing, isLoading: isLoadingExisting } = useUhidById(uhidId ? Number(uhidId) : undefined);
  const createMutation = useCreateUhid();
  const updateMutation = useUpdateUhid();
  const approveMutation = useApproveUhid();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors },
  } = useForm<UhidFormData>({
    resolver: zodResolver(uhidSchema),
    defaultValues: { gender: 'MALE', isCommercial: false },
  });

  useEffect(() => {
    if (existing) {
      reset({
        firstName: existing.firstName,
        lastName: existing.lastName,
        guardianName: existing.guardianName,
        guardianRelation: existing.guardianRelation,
        gender: existing.gender,
        dob: existing.dob,
        ageYears: existing.ageYears,
        ageMonths: existing.ageMonths,
        ageDays: existing.ageDays,
        mobile: existing.mobile,
        email: existing.email,
        addressLine: existing.addressLine,
        area: existing.area,
        city: existing.city,
        pincode: existing.pincode,
        idProofType: existing.idProofType,
        idProofNumber: existing.idProofNumber,
        occupation: existing.occupation,
        religion: existing.religion,
        caste: existing.caste,
        bloodGroup: existing.bloodGroup,
        maritalStatus: existing.maritalStatus,
        nationality: existing.nationality,
        emergencyContactName: existing.emergencyContactName,
        emergencyContactCountryCode: existing.emergencyContactCountryCode,
        emergencyContactMobile: existing.emergencyContactMobile,
        patientClass: existing.patientClass,
        tpaHolderName: existing.tpaHolderName,
        tpaPolicyNumber: existing.tpaPolicyNumber,
        tpaRelationship: existing.tpaRelationship,
        isCommercial: existing.isCommercial,
        commercialAmount: existing.commercialAmount,
      });
      if (existing.organizationId) {
        setOrganization({
          id: existing.organizationId,
          name: existing.organizationName ?? '',
          code: '',
          isTpa: existing.organizationIsTpa ?? false,
          isActive: true,
        });
      }
      setApprovalStatus(existing.approvalStatus);
    }
  }, [existing, reset]);

  const isCommercial = watch('isCommercial');
  const isTpaOrg = organization?.isTpa ?? false;

  const onSubmit = async (formData: UhidFormData) => {
    if (!organization) {
      setOrganizationError(true);
      return;
    }
    if (!selectedSite || !financialYear) {
      showToast('Select a site and financial year first', 'error');
      return;
    }
    setOrganizationError(false);

    const payload: UhidRequest = {
      ...formData,
      siteId: selectedSite.id,
      financialYear,
      organizationId: organization.id,
      email: formData.email || undefined,
      idProofType: (formData.idProofType || undefined) as UhidRequest['idProofType'],
      bloodGroup: (formData.bloodGroup || undefined) as UhidRequest['bloodGroup'],
      maritalStatus: (formData.maritalStatus || undefined) as UhidRequest['maritalStatus'],
      patientClass: (formData.patientClass || undefined) as UhidRequest['patientClass'],
    };

    try {
      if (isEditMode) {
        const updated = await updateMutation.mutateAsync({ id: Number(uhidId), data: payload });
        showToast('UHID updated successfully', 'success');
        setApprovalStatus(updated.approvalStatus);
      } else {
        const created = await createMutation.mutateAsync(payload);
        setSuccessUhidNumber(created.uhidNumber);
        setApprovalStatus(created.approvalStatus);
      }
    } catch (err) {
      Object.entries(readApiFieldErrors(err)).forEach(([field, message]) => {
        setError(field as keyof UhidFormData, { message });
      });
      showToast(readApiError(err, 'Save failed'), 'error');
    }
  };

  const handleApprove = async (approved: boolean) => {
    if (!uhidId) return;
    try {
      const result = await approveMutation.mutateAsync({ id: Number(uhidId), data: { approved } });
      setApprovalStatus(result.approvalStatus);
      showToast(`UHID ${approved ? 'approved' : 'declined'}`, 'success');
    } catch (err) {
      showToast(readApiError(err, 'Approval action failed'), 'error');
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  if (isEditMode && isLoadingExisting) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (successUhidNumber) {
    return (
      <Paper sx={{ p: 4, m: 3, textAlign: 'center', borderRadius: 3, border: '2px solid #16a34a' }}>
        <CheckCircleRoundedIcon sx={{ fontSize: 80, color: '#16a34a', mb: 2 }} />
        <Typography variant="h5" fontWeight={700}>
          UHID Created
        </Typography>
        <Typography variant="body1" sx={{ mt: 1 }}>
          UHID Number: <strong>{successUhidNumber}</strong>
        </Typography>
        <Chip
          label={approvalStatus === 'APPROVED' ? 'Auto-approved' : 'Pending Approval'}
          color={approvalStatus === 'APPROVED' ? 'success' : 'warning'}
          sx={{ mt: 2 }}
        />
        <Stack direction="row" spacing={2} justifyContent="center" sx={{ mt: 3 }}>
          <Button variant="outlined" onClick={() => navigate('/opd/registration')}>
            Back to Registration
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              setSuccessUhidNumber(null);
              reset({ gender: 'MALE', isCommercial: false });
              setOrganization(null);
            }}
          >
            Create Another UHID
          </Button>
        </Stack>
      </Paper>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1 }}>
        <BadgeRoundedIcon sx={{ color: '#2f80ff' }} />
        <Typography variant="h4" fontWeight={700}>
          {isEditMode ? 'Edit UHID' : 'New UHID Registration'}
        </Typography>
        {approvalStatus && (
          <Chip
            size="small"
            label={approvalStatus}
            color={approvalStatus === 'APPROVED' ? 'success' : approvalStatus === 'DECLINED' ? 'error' : 'warning'}
          />
        )}
      </Stack>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Create or update a patient's permanent identity record.
      </Typography>

      {isEditMode && approvalStatus === 'APPROVED' && (
        <Alert severity="info" sx={{ mb: 2 }}>
          This UHID is approved and locked — approved identity records cannot be edited from this screen.
        </Alert>
      )}

      {isEditMode && approvalStatus === 'PENDING' && currentUser?.role === UserRole.ADMIN && (
        <Alert
          severity="warning"
          sx={{ mb: 2 }}
          action={
            <Stack direction="row" spacing={1}>
              <Button color="error" size="small" onClick={() => handleApprove(false)} disabled={approveMutation.isPending}>
                Decline
              </Button>
              <Button color="success" size="small" variant="contained" onClick={() => handleApprove(true)} disabled={approveMutation.isPending}>
                Approve
              </Button>
            </Stack>
          }
        >
          This UHID is pending approval.
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)}>
        <Accordion defaultExpanded sx={{ mb: 2, borderRadius: 2, '&:before': { display: 'none' } }} variant="outlined">
          <AccordionSummary expandIcon={<ExpandMoreRoundedIcon />}>
            <Typography variant="subtitle1" fontWeight={700}>
              Identity & Demographics
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="First Name" required {...register('firstName')} error={!!errors.firstName} helperText={errors.firstName?.message} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Last Name" {...register('lastName')} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth select label="Gender" required {...register('gender')}>
                  {genderOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Guardian Name" {...register('guardianName')} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Guardian Relation" {...register('guardianRelation')} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  type="date"
                  label="Date of Birth"
                  InputLabelProps={{ shrink: true }}
                  {...register('dob')}
                  error={!!errors.dob}
                  helperText={errors.dob?.message}
                />
              </Grid>
              <Grid item xs={4} sm={2}>
                <TextField fullWidth type="number" label="Years" {...register('ageYears')} />
              </Grid>
              <Grid item xs={4} sm={2}>
                <TextField fullWidth type="number" label="Months" {...register('ageMonths')} />
              </Grid>
              <Grid item xs={4} sm={2}>
                <TextField fullWidth type="number" label="Days" {...register('ageDays')} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth select label="Blood Group" {...register('bloodGroup')}>
                  <MenuItem value="">—</MenuItem>
                  {bloodGroupOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth select label="Marital Status" {...register('maritalStatus')}>
                  <MenuItem value="">—</MenuItem>
                  {maritalStatusOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Religion" {...register('religion')} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Caste" {...register('caste')} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Nationality" {...register('nationality')} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth select label="Patient Class" {...register('patientClass')}>
                  <MenuItem value="">—</MenuItem>
                  {patientClassOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                  ))}
                </TextField>
              </Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>

        <Accordion defaultExpanded sx={{ mb: 2, borderRadius: 2, '&:before': { display: 'none' } }} variant="outlined">
          <AccordionSummary expandIcon={<ExpandMoreRoundedIcon />}>
            <Typography variant="subtitle1" fontWeight={700}>
              Contact & Address
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Mobile Number" required {...register('mobile')} error={!!errors.mobile} helperText={errors.mobile?.message} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Email" {...register('email')} error={!!errors.email} helperText={errors.email?.message} />
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth label="Address" multiline rows={2} {...register('addressLine')} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Area" {...register('area')} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="City" {...register('city')} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Pincode" {...register('pincode')} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Emergency Contact Name" {...register('emergencyContactName')} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Emergency Country Code" {...register('emergencyContactCountryCode')} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Emergency Contact Mobile"
                  {...register('emergencyContactMobile')}
                  error={!!errors.emergencyContactMobile}
                  helperText={errors.emergencyContactMobile?.message}
                />
              </Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>

        <Accordion defaultExpanded sx={{ mb: 2, borderRadius: 2, '&:before': { display: 'none' } }} variant="outlined">
          <AccordionSummary expandIcon={<ExpandMoreRoundedIcon />}>
            <Typography variant="subtitle1" fontWeight={700}>
              Identification & Insurance
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth select label="ID Proof Type" {...register('idProofType')}>
                  <MenuItem value="">—</MenuItem>
                  {idProofTypeOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="ID Proof Number"
                  {...register('idProofNumber')}
                  error={!!errors.idProofNumber}
                  helperText={errors.idProofNumber?.message}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Occupation" {...register('occupation')} />
              </Grid>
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
            </Grid>
          </AccordionDetails>
        </Accordion>

        <Accordion sx={{ mb: 3, borderRadius: 2, '&:before': { display: 'none' } }} variant="outlined">
          <AccordionSummary expandIcon={<ExpandMoreRoundedIcon />}>
            <Typography variant="subtitle1" fontWeight={700}>
              Commercial Registration (optional)
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <FormControlLabel control={<Switch {...register('isCommercial')} />} label="This is a paid (commercial) UHID" />
              </Grid>
              {isCommercial && (
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth type="number" label="Amount" {...register('commercialAmount')} />
                </Grid>
              )}
            </Grid>
          </AccordionDetails>
        </Accordion>

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
          <Button variant="outlined" onClick={() => navigate('/opd/registration')}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSaving || approvalStatus === 'APPROVED'}>
            {isSaving ? <CircularProgress size={24} /> : isEditMode ? 'Save Changes' : 'Create UHID'}
          </Button>
        </Box>
      </form>
    </Box>
  );
}
