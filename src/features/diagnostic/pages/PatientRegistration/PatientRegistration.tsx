import { navyBand } from '../../components/pageTheme';
import { useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  FormControlLabel,
  Grid,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import ContactPhoneOutlinedIcon from '@mui/icons-material/ContactPhoneOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { patientService } from '../../services/patientService';
import type {
  Patient,
  PatientRegistrationRequest,
} from '../../types/lab.types';

import { useAppContextStore } from '../../../context/store/appContextStore';
import {
  readApiError,
  readApiFieldErrors,
} from '../../../../shared/services/apiError';

// Keep the existing schema and field names unchanged.
const patientSchema = z.object({
  firstName: z.string().min(2, 'First name is required'),
  lastName: z.string().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  dob: z.string().optional(),
  mobile: z.string().regex(/^[0-9]{10}$/, 'Enter valid 10-digit mobile number'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().regex(/^[0-9]{6}$/, 'Enter valid 6-digit pincode').optional().or(z.literal('')),
  referredBy: z.string().optional(),
  patientType: z.enum(['OPD', 'IPD', 'DAY_CARE', 'EMERGENCY']),
  approved: z.boolean(),
  expired: z.boolean(),
  discarded: z.boolean(),
  tpaPatient: z.boolean(),
  discharged: z.boolean(),
  visitNumber: z.string().optional(),
});

type PatientFormData = z.infer<typeof patientSchema>;

// Diagnostic Command Center theme.
const COLORS = {
  primary: '#2F80FF',
  navy: '#17325C',
  background: '#F5F8FD',
  surface: '#FFFFFF',
  border: '#E6EDF6',
  text: '#405674',
  muted: '#788BA5',
  success: '#16A36A',
};

const inputSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
    '& fieldset': {
      borderColor: COLORS.border,
    },
    '&:hover fieldset': {
      borderColor: COLORS.primary,
    },
    '&.Mui-focused fieldset': {
      borderColor: COLORS.primary,
    },
  },
  '& .MuiInputLabel-root.Mui-focused': {
    color: COLORS.primary,
  },
};

interface SectionProps {
  title: string;
  subtitle: string;
  icon: ReactNode;
  children: ReactNode;
}

function FormSection({
  title,
  subtitle,
  icon,
  children,
}: SectionProps) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, md: 2.5 },
        mb: 2.5,
        border: `1px solid ${COLORS.border}`,
        borderRadius: 3,
        boxShadow: '0 5px 20px rgba(23, 50, 92, 0.045)',
        backgroundColor: COLORS.surface,
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={1.5}
        sx={{ mb: 2.5 }}
      >
        <Box
          sx={{
            width: 42,
            height: 42,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 2,
            color: COLORS.primary,
            backgroundColor: '#EDF4FF',
          }}
        >
          {icon}
        </Box>

        <Box>
          <Typography
            variant="subtitle1"
            fontWeight={700}
            color={COLORS.navy}
          >
            {title}
          </Typography>

          <Typography variant="caption" color={COLORS.muted}>
            {subtitle}
          </Typography>
        </Box>
      </Stack>

      <Grid container spacing={2}>
        {children}
      </Grid>
    </Paper>
  );
}

export default function PatientRegistration() {
  const [error, setPageError] = useState<string | null>(null);
  const [success, setSuccess] = useState<Patient | null>(null);

  const queryClient = useQueryClient();

  const selectedSite = useAppContextStore(
    (state) => state.selectedSite
  );

  const financialYear = useAppContextStore(
    (state) => state.financialYear
  );

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    reset,
    setError,
  } = useForm<PatientFormData>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      patientType: 'OPD',
      approved: true,
      expired: false,
      discarded: false,
      tpaPatient: false,
      discharged: false,
    },
  });

  const mutation = useMutation({
    mutationFn: (data: PatientFormData) => {
      const payload: PatientRegistrationRequest = {
        ...data,
        siteId: selectedSite?.id ?? '',
        financialYear: financialYear ?? undefined,
        email: data.email || undefined,
        pincode: data.pincode || undefined,
      };

      return patientService.register(payload);
    },

    onSuccess: (data) => {
      setSuccess(data);
      setPageError(null);

      queryClient.invalidateQueries({
        queryKey: ['patients'],
      });

      reset();
    },

    onError: (err: unknown) => {
      const fieldErrors = readApiFieldErrors(err);

      Object.entries(fieldErrors).forEach(([field, message]) => {
        if (field in patientSchema.shape) {
          setError(field as keyof PatientFormData, {
            message,
          });
        }
      });

      setPageError(
        readApiError(err, 'Registration failed')
      );
    },
  });

  const onSubmit = (data: PatientFormData) => {
    if (!selectedSite) {
      setPageError(
        'Select a hospital site before registering a patient'
      );
      return;
    }

    setPageError(null);
    mutation.mutate(data);
  };

  const blockEnterSubmit = (
    event: KeyboardEvent<HTMLFormElement>
  ) => {
    if (
      event.key === 'Enter' &&
      event.target instanceof HTMLInputElement
    ) {
      event.preventDefault();
    }
  };

  // Correctly attach React Hook Form refs to MUI input elements.
  const field = (name: keyof PatientFormData) => {
    const registration = register(name);

    return {
      name: registration.name,
      onChange: registration.onChange,
      onBlur: registration.onBlur,
      inputRef: registration.ref,
      fullWidth: true,
      size: 'small' as const,
      error: !!errors[name],
      helperText: errors[name]?.message,
      sx: inputSx,
    };
  };

  return (
    <Box
      sx={{
        width: '100%',
        minHeight: '100%',
        p: { xs: 1.5, md: 2.5 },
        boxSizing: 'border-box',
        backgroundColor: COLORS.background,
      }}
    >
      {/* Shared Diagnostic Command Center page header */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        gap={2}
        sx={{ ...navyBand, mb: 3 }}
      >
        <Box>
          <Typography fontSize={{ xs: 23, md: 27 }} fontWeight={800} color={COLORS.navy}>
            Patient Registration
          </Typography>
          <Typography fontSize={13} color={COLORS.muted} mt={0.5}>
            Register a new patient in the diagnostic system
          </Typography>
        </Box>
        <Chip
          label="New Patient"
          size="small"
          sx={{ bgcolor: '#EDF4FF', color: COLORS.primary, fontWeight: 700, borderRadius: 2 }}
        />
      </Stack>

      <Paper
        elevation={0}
        sx={{
          p: { xs: 1.5, md: 3 },
          border: `1px solid ${COLORS.border}`,
          borderRadius: 3,
          backgroundColor: COLORS.surface,
        }}
      >
        {error && (
          <Alert
            severity="error"
            onClose={() => setPageError(null)}
            sx={{ mb: 2.5, borderRadius: 2 }}
          >
            {error}
          </Alert>
        )}

        <Box
          component="form"
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          onKeyDown={blockEnterSubmit}
        >
          <FormSection
            title="Personal Information"
            subtitle="Basic patient identification details"
            icon={<PersonOutlineIcon />}
          >
            <Grid item xs={12} sm={6}>
              <TextField
                {...field('firstName')}
                label="First Name"
                required
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                {...field('lastName')}
                label="Last Name"
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <Controller
                name="gender"
                control={control}
                render={({ field: controllerField }) => (
                  <TextField
                    select
                    fullWidth
                    size="small"
                    label="Gender"
                    required
                    value={controllerField.value ?? ''}
                    onChange={controllerField.onChange}
                    onBlur={controllerField.onBlur}
                    error={!!errors.gender}
                    helperText={errors.gender?.message}
                    sx={inputSx}
                  >
                    <MenuItem value="MALE">Male</MenuItem>
                    <MenuItem value="FEMALE">Female</MenuItem>
                    <MenuItem value="OTHER">Other</MenuItem>
                  </TextField>
                )}
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <TextField
                {...field('dob')}
                type="date"
                label="DOB"
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <Controller
                name="patientType"
                control={control}
                render={({ field: controllerField }) => (
                  <TextField
                    select
                    fullWidth
                    size="small"
                    label="Patient Type"
                    value={controllerField.value}
                    onChange={controllerField.onChange}
                    onBlur={controllerField.onBlur}
                    error={!!errors.patientType}
                    helperText={errors.patientType?.message}
                    sx={inputSx}
                  >
                    <MenuItem value="OPD">OPD</MenuItem>
                    <MenuItem value="IPD">IPD</MenuItem>
                    <MenuItem value="DAY_CARE">Day Care</MenuItem>
                    <MenuItem value="EMERGENCY">Emergency</MenuItem>
                  </TextField>
                )}
              />
            </Grid>
          </FormSection>

          <FormSection
            title="Contact Details"
            subtitle="Patient contact information"
            icon={<ContactPhoneOutlinedIcon />}
          >
            <Grid item xs={12} sm={6}>
              <TextField
                {...field('mobile')}
                label="Mobile"
                required
                inputProps={{ maxLength: 10, inputMode: 'numeric' }}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                {...field('email')}
                label="Email"
                type="email"
              />
            </Grid>
          </FormSection>

          <FormSection
            title="Address"
            subtitle="Residential and location details"
            icon={<LocationOnOutlinedIcon />}
          >
            <Grid item xs={12}>
              <TextField
                {...field('address')}
                multiline
                rows={2}
                label="Address"
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <TextField {...field('city')} label="City" />
            </Grid>

            <Grid item xs={12} sm={4}>
              <TextField {...field('state')} label="State" />
            </Grid>

            <Grid item xs={12} sm={4}>
              <TextField
                {...field('pincode')}
                label="Pincode"
                inputProps={{ maxLength: 6, inputMode: 'numeric' }}
              />
            </Grid>
          </FormSection>

          <FormSection
            title="Visit Details"
            subtitle="Referral and patient registration status"
            icon={<AssignmentOutlinedIcon />}
          >
            <Grid item xs={12} sm={6}>
              <TextField
                {...field('referredBy')}
                label="Referred By"
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                {...field('visitNumber')}
                label="Visit Number"
                helperText="IPD, day care, or emergency number"
              />
            </Grid>

            <Grid item xs={12}>
              <Box
                sx={{
                  p: 2,
                  borderRadius: 2,
                  backgroundColor: '#F7F9FD',
                  border: `1px solid ${COLORS.border}`,
                }}
              >
                <Typography
                  variant="subtitle2"
                  fontWeight={700}
                  color={COLORS.navy}
                  sx={{ mb: 1.5 }}
                >
                  Patient Status
                </Typography>

                <Grid container spacing={1}>
                  {(
                    [
                      ['approved', 'Approved patient'],
                      ['tpaPatient', 'TPA / organization patient'],
                      ['expired', 'Expired'],
                      ['discarded', 'Discarded'],
                      ['discharged', 'Discharged'],
                    ] as const
                  ).map(([name, label]) => (
                    <Grid item xs={12} sm={6} md={4} key={name}>
                      <Controller
                        name={name}
                        control={control}
                        render={({ field: checkboxField }) => (
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={!!checkboxField.value}
                                onChange={(event) =>
                                  checkboxField.onChange(
                                    event.target.checked
                                  )
                                }
                                onBlur={checkboxField.onBlur}
                                size="small"
                                sx={{
                                  color: COLORS.primary,
                                  '&.Mui-checked': {
                                    color: COLORS.primary,
                                  },
                                }}
                              />
                            }
                            label={
                              <Typography
                                variant="body2"
                                color={COLORS.text}
                              >
                                {label}
                              </Typography>
                            }
                          />
                        )}
                      />
                    </Grid>
                  ))}
                </Grid>
              </Box>
            </Grid>
          </FormSection>

          {/* Form actions */}
          <Stack
            direction={{ xs: 'column-reverse', sm: 'row' }}
            justifyContent="flex-end"
            alignItems="center"
            spacing={1.5}
            sx={{
              pt: 2,
              borderTop: `1px solid ${COLORS.border}`,
            }}
          >
            <Button
              type="button"
              variant="outlined"
              color="inherit"
              disabled={mutation.isPending}
              onClick={() => {
                reset();
                setPageError(null);
              }}
              sx={{
                minWidth: 120,
                borderRadius: 2,
                textTransform: 'none',
              }}
            >
              Reset
            </Button>

            <Button
              type="submit"
              variant="contained"
              disabled={mutation.isPending}
              startIcon={
                mutation.isPending ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  <PersonAddAlt1Icon />
                )
              }
              sx={{
                minWidth: 180,
                borderRadius: 2,
                py: 1,
                fontWeight: 700,
                textTransform: 'none',
                backgroundColor: COLORS.primary,
                boxShadow: 'none',
                '&:hover': {
                  backgroundColor: '#2169DB',
                  boxShadow: 'none',
                },
              }}
            >
              {mutation.isPending ? 'Registering...' : 'Register Patient'}
            </Button>
          </Stack>
        </Box>
      </Paper>

      {/* Registration success dialog */}
      <Dialog
        open={!!success}
        onClose={() => setSuccess(null)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3,
            p: 1,
          },
        }}
      >
        <DialogContent sx={{ textAlign: 'center', pt: 4 }}>
          <CheckCircleIcon
            sx={{
              fontSize: 68,
              color: COLORS.success,
              mb: 1.5,
            }}
          />

          <Typography
            variant="h5"
            fontWeight={750}
            color={COLORS.navy}
          >
            Patient Registered!
          </Typography>

          <Typography
            variant="body2"
            color={COLORS.muted}
            sx={{ mt: 1 }}
          >
            Patient registration completed successfully.
          </Typography>

          <Box
            sx={{
              mt: 2.5,
              p: 2,
              borderRadius: 2,
              backgroundColor: '#F3F7FF',
            }}
          >
            <Typography variant="caption" color={COLORS.muted}>
              Patient UHID
            </Typography>

            <Typography
              variant="h6"
              fontWeight={750}
              color={COLORS.primary}
            >
              {success?.uhid}
            </Typography>

            <Chip
              label={`${success?.firstName ?? ''} ${success?.lastName ?? ''}`.trim()}
              color="primary"
              variant="outlined"
              sx={{ mt: 1, borderRadius: 2 }}
            />
          </Box>
        </DialogContent>

        <DialogActions sx={{ justifyContent: 'center', pb: 3 }}>
          <Button
            variant="contained"
            onClick={() => setSuccess(null)}
            sx={{
              minWidth: 120,
              borderRadius: 2,
              textTransform: 'none',
            }}
          >
            Done
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}