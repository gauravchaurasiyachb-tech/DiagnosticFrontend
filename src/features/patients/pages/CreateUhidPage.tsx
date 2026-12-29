import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Typography,
  Autocomplete,
} from '@mui/material'
import {
  ExpandMore,
  Person,
  Phone,
  Badge,
  LocationOn,
  LocalHospital,
  WorkOutline,
  ArrowBack,
  Save,
  Fingerprint,
  ContactEmergency,
  HealthAndSafety,
} from '@mui/icons-material'
import { useForm, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { uhidService } from '../services/uhidService'
import apiClient from '../../../shared/services/apiClient'
import { readApiError, readApiFieldErrors } from '../../../shared/services/apiError'
import { useAppContextStore } from '../../context/store/appContextStore'
import type {
  Gender,
  MaritalStatus,
  GuardianRelation,
} from '../types/uhid.types'

// ==================== SCHEMA ====================

const optionalString = (max = 100) =>
  z.string().max(max).optional().or(z.literal(''))

const uhidSchema = z.object({
  // Basic / ABHA
  abhaNumber: z
    .string()
    .regex(/^[0-9]{14}$/, 'ABHA must be 14 digits')
    .optional()
    .or(z.literal('')),
  abhaAddress: optionalString(100),

  // Name
  firstName: z.string().min(2, 'First name required').max(50),
  middleName: optionalString(50),
  lastName: optionalString(50),
  guardianName: optionalString(100),
  guardianRelation: z
    .enum(['FATHER', 'MOTHER', 'SPOUSE', 'GUARDIAN'])
    .optional()
    .or(z.literal('')),

  // Contact
  mobile: z.string().regex(/^[0-9]{10}$/, 'Mobile must be 10 digits'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  emergencyContactName: optionalString(100),
  emergencyContactMobile: z
    .string()
    .regex(/^[0-9]{10}$/, 'Must be 10 digits')
    .optional()
    .or(z.literal('')),
  emergencyContactRelation: optionalString(50),

  // Demographics
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  maritalStatus: z
    .enum(['SINGLE', 'MARRIED', 'DIVORCED', 'WIDOWED'])
    .optional()
    .or(z.literal('')),
  dob: z.string().optional().or(z.literal('')),
  bloodGroup: z
    .enum(['A_POSITIVE', 'A_NEGATIVE', 'B_POSITIVE', 'B_NEGATIVE', 'AB_POSITIVE', 'AB_NEGATIVE', 'O_POSITIVE', 'O_NEGATIVE'])
    .optional()
    .or(z.literal('')),
  nationality: optionalString(50),
  religion: optionalString(50),
  caste: optionalString(50),

  // ID
  idType: z
    .enum(['AADHAAR', 'PAN', 'VOTER', 'PASSPORT', 'DL'])
    .optional()
    .or(z.literal('')),
  idNumber: optionalString(50),

  // Address
  address: optionalString(200),
  area: optionalString(100),
  city: optionalString(100),
  state: optionalString(100),
  pincode: z
    .string()
    .regex(/^[0-9]{6}$/, 'Pincode must be 6 digits')
    .optional()
    .or(z.literal('')),
  permanentAddress: optionalString(200),

  // Clinical
  allergy: optionalString(500),
  hypertension: z.boolean().optional(),
  diabetic: z.boolean().optional(),
  remark: optionalString(500),

  // Empanelment
  empanelment: z
    .enum(['CASH', 'INSURANCE', 'CORPORATE'])
    .optional()
    .or(z.literal('')),
  insuranceCompany: optionalString(100),
  corporateEmployee: optionalString(100),
  holderName: optionalString(100),
  policyNumber: optionalString(50),
  relationship: optionalString(50),
  rankNo: optionalString(50),
  amount: z.coerce.number().optional(),
  netAmount: z.coerce.number().optional(),
})

type UhidFormData = z.infer<typeof uhidSchema>

const BLOOD_GROUPS = [
  ['A_POSITIVE', 'A+'],
  ['A_NEGATIVE', 'A-'],
  ['B_POSITIVE', 'B+'],
  ['B_NEGATIVE', 'B-'],
  ['AB_POSITIVE', 'AB+'],
  ['AB_NEGATIVE', 'AB-'],
  ['O_POSITIVE', 'O+'],
  ['O_NEGATIVE', 'O-'],
] as const

const ID_PROOF_TYPE = {
  AADHAAR: 'AADHAAR',
  PAN: 'PAN',
  VOTER: 'VOTER_ID',
  PASSPORT: 'PASSPORT',
  DL: 'DRIVING_LICENSE',
} as const

const FIELD_SECTION: Record<string, string> = {
  abhaNumber: 'basic',
  abhaAddress: 'basic',
  firstName: 'basic',
  middleName: 'basic',
  lastName: 'basic',
  guardianName: 'basic',
  guardianRelation: 'basic',
  mobile: 'contact',
  email: 'contact',
  emergencyContactName: 'contact',
  emergencyContactMobile: 'contact',
  emergencyContactRelation: 'contact',
  gender: 'demo',
  maritalStatus: 'demo',
  dob: 'demo',
  bloodGroup: 'demo',
  nationality: 'demo',
  religion: 'demo',
  caste: 'demo',
  idType: 'id',
  idNumber: 'id',
  address: 'address',
  area: 'address',
  city: 'address',
  state: 'address',
  pincode: 'address',
  permanentAddress: 'address',
  allergy: 'clinical',
  remark: 'clinical',
  empanelment: 'empanel',
  amount: 'empanel',
  netAmount: 'empanel',
}

type OrganizationOption = { id: number; name: string; code: string }

// ==================== COMPONENT ====================

export default function CreateUhidPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const selectedSite = useAppContextStore((state) => state.selectedSite)
  const siteId = selectedSite?.id || ''
  const financialYear = useAppContextStore((state) => state.financialYear || '')

  const [error, setPageError] = useState<string | null>(null)
  const [organization, setOrganization] = useState<OrganizationOption | null>(null)
  const [organizationError, setOrganizationError] = useState('')
  const [loading, setLoading] = useState(false)
  const [expanded, setExpanded] = useState<string | false>('basic')

  const organizations = useQuery({
    queryKey: ['organizations', 'uhid-create'],
    queryFn: async () => {
      const response = await apiClient.get('/patients/organizations', { params: { size: 50 } })
      return (response.data.data?.content ?? []) as OrganizationOption[]
    },
  })

  const {
    register,
    handleSubmit,
    watch,
    setError: setFieldError,
    formState: { errors },
  } = useForm<UhidFormData>({
    resolver: zodResolver(uhidSchema),
    defaultValues: {
      gender: 'MALE',
      nationality: 'Indian',
      empanelment: 'CASH',
      hypertension: false,
      diabetic: false,
    },
  })

  const empanelmentValue = watch('empanelment')

  const toggleAccordion = (panel: string) => (_: unknown, isExpanded: boolean) => {
    setExpanded(isExpanded ? panel : false)
  }

  const showFormErrors = (formErrors: FieldErrors<UhidFormData>) => {
    const messages = Object.values(formErrors)
      .map((item) => item?.message)
      .filter((message): message is string => Boolean(message))
    setPageError(messages.join(' · ') || 'Please fix the highlighted fields.')
    const firstField = Object.keys(formErrors)[0]
    if (firstField && FIELD_SECTION[firstField]) setExpanded(FIELD_SECTION[firstField])
  }

  const onSubmit = async (data: UhidFormData) => {
    setPageError(null)
    setOrganizationError('')
    if (!siteId || !financialYear) {
      setPageError('Select a site and financial year before creating a UHID.')
      return
    }
    if ((organizations.data?.length ?? 0) > 0 && !organization) {
      setOrganizationError('Organization is required')
      setPageError('Organization is required')
      setExpanded('empanel')
      return
    }
    setLoading(true)

    try {
      const created = await uhidService.create({
        siteId,
        financialYear,
        organizationId: organization?.id,
        abhaNumber: data.abhaNumber || undefined,
        abhaAddress: data.abhaAddress || undefined,
        firstName: data.firstName,
        lastName: data.lastName || undefined,
        guardianName: data.guardianName || undefined,
        guardianRelation: (data.guardianRelation as GuardianRelation) || undefined,
        mobile: data.mobile,
        email: data.email || undefined,
        emergencyContactName: data.emergencyContactName || undefined,
        emergencyContactMobile: data.emergencyContactMobile || undefined,
        gender: data.gender as Gender,
        maritalStatus: (data.maritalStatus as MaritalStatus) || undefined,
        dob: data.dob || undefined,
        bloodGroup: data.bloodGroup || undefined,
        nationality: data.nationality || undefined,
        religion: data.religion || undefined,
        caste: data.caste || undefined,
        idProofType: data.idType ? ID_PROOF_TYPE[data.idType] : undefined,
        idProofNumber: data.idNumber || undefined,
        addressLine: data.address || undefined,
        area: data.area || undefined,
        city: data.city || undefined,
        pincode: data.pincode || undefined,
        permanentAddressLine: data.permanentAddress || undefined,
        allergies: data.allergy ? [data.allergy] : undefined,
        hypertension: data.hypertension,
        diabetic: data.diabetic,
        tpaHolderName: data.holderName || undefined,
        tpaPolicyNumber: data.policyNumber || undefined,
        tpaRelationship: data.relationship || undefined,
        isCommercial: Boolean(data.amount && data.amount > 0),
        commercialAmount: data.amount,
      })

      queryClient.invalidateQueries({ queryKey: ['uhids'] })
      navigate(`/patients/${created.id}`)
    } catch (err: unknown) {
      const apiFields = readApiFieldErrors(err)
      const fieldAlias: Record<string, keyof UhidFormData> = {
        addressLine: 'address',
        idProofNumber: 'idNumber',
        idProofType: 'idType',
        permanentAddressLine: 'permanentAddress',
      }
      Object.entries(apiFields).forEach(([field, message]) => {
        if (field === 'organizationId') {
          setOrganizationError(message)
          setExpanded('empanel')
          return
        }
        const formField = fieldAlias[field] ?? (field as keyof UhidFormData)
        setFieldError(formField, { message })
        if (FIELD_SECTION[formField]) setExpanded(FIELD_SECTION[formField])
      })
      if (axios.isAxiosError(err) || err instanceof Error) {
        setPageError(readApiError(err, 'Failed to create UHID'))
      } else {
        setPageError('Failed to create UHID. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box sx={{ p: { xs: 1, sm: 1.5, md: 2 } }}>
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          mb: 3,
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <IconButton
            onClick={() => navigate('/patients')}
            sx={{
              bgcolor: '#eef5ff',
              color: '#2f80ff',
              '&:hover': { bgcolor: '#dceaff' },
            }}
          >
            <ArrowBack />
          </IconButton>
          <Box>
            <Typography variant="h5" fontWeight={700} sx={{ color: '#172b4d' }}>
              Create New UHID
            </Typography>
            <Typography variant="body2" sx={{ color: '#6b7b92', mt: 0.5 }}>
              Register a new patient master record with full details
            </Typography>
          </Box>
        </Stack>

        <Chip
          icon={<Badge sx={{ fontSize: 16 }} />}
          label={`Site: ${siteId}`}
          sx={{
            bgcolor: '#eef5ff',
            color: '#2f80ff',
            fontWeight: 600,
            '& .MuiChip-icon': { color: '#2f80ff' },
          }}
        />
      </Box>

      {!siteId || !financialYear ? (
        <Alert severity="warning" sx={{ mb: 3, borderRadius: 2 }}>
          Select a site and financial year before creating a UHID.
        </Alert>
      ) : null}
      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit, showFormErrors)}>
        {/* ==================== SECTION 1: BASIC ==================== */}
        <Accordion
          expanded={expanded === 'basic'}
          onChange={toggleAccordion('basic')}
          elevation={0}
          sx={accordionSx}
        >
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <SectionIcon icon={<Fingerprint />} />
              <Box>
                <Typography sx={{ fontWeight: 700, color: '#172b4d', fontSize: '0.95rem' }}>
                  Basic & ABHA
                </Typography>
                <Typography sx={{ fontSize: '0.75rem', color: '#6b7b92' }}>
                  ABHA number and address (optional)
                </Typography>
              </Box>
            </Stack>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2.5}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="ABHA Number"
                  placeholder="14-digit ABHA"
                  {...register('abhaNumber')}
                  error={!!errors.abhaNumber}
                  helperText={errors.abhaNumber?.message}
                  inputProps={{ maxLength: 14, inputMode: 'numeric' }}
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="ABHA Address"
                  placeholder="user@abdm"
                  {...register('abhaAddress')}
                  error={!!errors.abhaAddress}
                  helperText={errors.abhaAddress?.message}
                  sx={fieldSx}
                />
              </Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>

        {/* ==================== SECTION 2: NAME ==================== */}
        <Accordion
          expanded={expanded === 'name'}
          onChange={toggleAccordion('name')}
          elevation={0}
          sx={accordionSx}
        >
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <SectionIcon icon={<Person />} />
              <Box>
                <Typography sx={{ fontWeight: 700, color: '#172b4d', fontSize: '0.95rem' }}>
                  Patient Name <RequiredMark />
                </Typography>
                <Typography sx={{ fontSize: '0.75rem', color: '#6b7b92' }}>
                  First, middle, last name and guardian
                </Typography>
              </Box>
            </Stack>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2.5}>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="First Name"
                  required
                  placeholder="John"
                  {...register('firstName')}
                  error={!!errors.firstName}
                  helperText={errors.firstName?.message}
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Middle Name"
                  placeholder="Kumar"
                  {...register('middleName')}
                  error={!!errors.middleName}
                  helperText={errors.middleName?.message}
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Last Name"
                  placeholder="Doe"
                  {...register('lastName')}
                  error={!!errors.lastName}
                  helperText={errors.lastName?.message}
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Guardian's Name"
                  placeholder="Father / Mother / Spouse name"
                  {...register('guardianName')}
                  error={!!errors.guardianName}
                  helperText={errors.guardianName?.message}
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  select
                  label="Guardian Relation"
                  defaultValue=""
                  {...register('guardianRelation')}
                  error={!!errors.guardianRelation}
                  helperText={errors.guardianRelation?.message}
                  sx={fieldSx}
                >
                  <MenuItem value="">Not specified</MenuItem>
                  <MenuItem value="FATHER">Father</MenuItem>
                  <MenuItem value="MOTHER">Mother</MenuItem>
                  <MenuItem value="SPOUSE">Spouse</MenuItem>
                  <MenuItem value="GUARDIAN">Guardian</MenuItem>
                </TextField>
              </Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>

        {/* ==================== SECTION 3: CONTACT ==================== */}
        <Accordion
          expanded={expanded === 'contact'}
          onChange={toggleAccordion('contact')}
          elevation={0}
          sx={accordionSx}
        >
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <SectionIcon icon={<Phone />} />
              <Box>
                <Typography sx={{ fontWeight: 700, color: '#172b4d', fontSize: '0.95rem' }}>
                  Contact <RequiredMark />
                </Typography>
                <Typography sx={{ fontSize: '0.75rem', color: '#6b7b92' }}>
                  Mobile, email, and emergency contact
                </Typography>
              </Box>
            </Stack>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2.5}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Mobile Number"
                  required
                  placeholder="9876543210"
                  {...register('mobile')}
                  inputProps={{ maxLength: 10, inputMode: 'numeric' }}
                  error={!!errors.mobile}
                  helperText={errors.mobile?.message}
                  sx={fieldSx}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Phone sx={{ color: '#6b7b92', fontSize: 20 }} />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Email"
                  type="email"
                  placeholder="john@example.com"
                  {...register('email')}
                  error={!!errors.email}
                  helperText={errors.email?.message}
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12}>
                <DividerLabel icon={<ContactEmergency />} label="Emergency Contact" />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Person Name"
                  placeholder="Emergency contact name"
                  {...register('emergencyContactName')}
                  error={!!errors.emergencyContactName}
                  helperText={errors.emergencyContactName?.message}
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Mobile No."
                  placeholder="9876543210"
                  {...register('emergencyContactMobile')}
                  inputProps={{ maxLength: 10, inputMode: 'numeric' }}
                  error={!!errors.emergencyContactMobile}
                  helperText={errors.emergencyContactMobile?.message}
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Relation"
                  placeholder="Spouse / Brother / Friend"
                  {...register('emergencyContactRelation')}
                  error={!!errors.emergencyContactRelation}
                  helperText={errors.emergencyContactRelation?.message}
                  sx={fieldSx}
                />
              </Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>

        {/* ==================== SECTION 4: DEMOGRAPHICS ==================== */}
        <Accordion
          expanded={expanded === 'demo'}
          onChange={toggleAccordion('demo')}
          elevation={0}
          sx={accordionSx}
        >
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <SectionIcon icon={<HealthAndSafety />} />
              <Box>
                <Typography sx={{ fontWeight: 700, color: '#172b4d', fontSize: '0.95rem' }}>
                  Demographics <RequiredMark />
                </Typography>
                <Typography sx={{ fontSize: '0.75rem', color: '#6b7b92' }}>
                  Gender, DOB, blood group, marital status
                </Typography>
              </Box>
            </Stack>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2.5}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  select
                  label="Gender"
                  required
                  {...register('gender')}
                  error={!!errors.gender}
                  helperText={errors.gender?.message}
                  sx={fieldSx}
                >
                  <MenuItem value="MALE">Male</MenuItem>
                  <MenuItem value="FEMALE">Female</MenuItem>
                  <MenuItem value="OTHER">Other</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  select
                  label="Marital Status"
                  defaultValue=""
                  {...register('maritalStatus')}
                  error={!!errors.maritalStatus}
                  helperText={errors.maritalStatus?.message}
                  sx={fieldSx}
                >
                  <MenuItem value="">Not specified</MenuItem>
                  <MenuItem value="SINGLE">Single</MenuItem>
                  <MenuItem value="MARRIED">Married</MenuItem>
                  <MenuItem value="DIVORCED">Divorced</MenuItem>
                  <MenuItem value="WIDOWED">Widowed</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Date of Birth"
                  type="date"
                  {...register('dob')}
                  error={!!errors.dob}
                  helperText={errors.dob?.message}
                  sx={fieldSx}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  select
                  label="Blood Group"
                  defaultValue=""
                  {...register('bloodGroup')}
                  error={!!errors.bloodGroup}
                  helperText={errors.bloodGroup?.message}
                  sx={fieldSx}
                >
                  <MenuItem value="">Not specified</MenuItem>
                  {BLOOD_GROUPS.map(([value, label]) => (
                    <MenuItem key={value} value={value}>
                      {label}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  label="Nationality"
                  placeholder="Indian"
                  {...register('nationality')}
                  error={!!errors.nationality}
                  helperText={errors.nationality?.message}
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Religion"
                  placeholder="Hindu / Muslim / Christian"
                  {...register('religion')}
                  error={!!errors.religion}
                  helperText={errors.religion?.message}
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Caste"
                  placeholder="General / OBC / SC / ST"
                  {...register('caste')}
                  error={!!errors.caste}
                  helperText={errors.caste?.message}
                  sx={fieldSx}
                />
              </Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>

        {/* ==================== SECTION 5: ID ==================== */}
        <Accordion
          expanded={expanded === 'id'}
          onChange={toggleAccordion('id')}
          elevation={0}
          sx={accordionSx}
        >
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <SectionIcon icon={<Badge />} />
              <Box>
                <Typography sx={{ fontWeight: 700, color: '#172b4d', fontSize: '0.95rem' }}>
                  Identification
                </Typography>
                <Typography sx={{ fontSize: '0.75rem', color: '#6b7b92' }}>
                  Aadhaar, PAN, Voter ID, Passport, or DL
                </Typography>
              </Box>
            </Stack>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2.5}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  select
                  label="ID Type"
                  defaultValue=""
                  {...register('idType')}
                  error={!!errors.idType}
                  helperText={errors.idType?.message}
                  sx={fieldSx}
                >
                  <MenuItem value="">Not specified</MenuItem>
                  <MenuItem value="AADHAAR">Aadhaar</MenuItem>
                  <MenuItem value="PAN">PAN</MenuItem>
                  <MenuItem value="VOTER">Voter ID</MenuItem>
                  <MenuItem value="PASSPORT">Passport</MenuItem>
                  <MenuItem value="DL">Driving License</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="ID Number"
                  placeholder="Enter ID number"
                  {...register('idNumber')}
                  error={!!errors.idNumber}
                  helperText={errors.idNumber?.message}
                  sx={fieldSx}
                />
              </Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>

        {/* ==================== SECTION 6: ADDRESS ==================== */}
        <Accordion
          expanded={expanded === 'address'}
          onChange={toggleAccordion('address')}
          elevation={0}
          sx={accordionSx}
        >
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <SectionIcon icon={<LocationOn />} />
              <Box>
                <Typography sx={{ fontWeight: 700, color: '#172b4d', fontSize: '0.95rem' }}>
                  Address
                </Typography>
                <Typography sx={{ fontSize: '0.75rem', color: '#6b7b92' }}>
                  Current and permanent address
                </Typography>
              </Box>
            </Stack>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2.5}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Address"
                  placeholder="Street, building, landmark"
                  multiline
                  rows={2}
                  {...register('address')}
                  error={!!errors.address}
                  helperText={errors.address?.message}
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Area / Locality"
                  placeholder="Area name"
                  {...register('area')}
                  error={!!errors.area}
                  helperText={errors.area?.message}
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="City"
                  placeholder="Ahmedabad"
                  {...register('city')}
                  error={!!errors.city}
                  helperText={errors.city?.message}
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="State"
                  placeholder="Gujarat"
                  {...register('state')}
                  error={!!errors.state}
                  helperText={errors.state?.message}
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="PIN Code"
                  placeholder="380001"
                  {...register('pincode')}
                  inputProps={{ maxLength: 6, inputMode: 'numeric' }}
                  error={!!errors.pincode}
                  helperText={errors.pincode?.message}
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Permanent Address"
                  placeholder="If different from above"
                  multiline
                  rows={2}
                  {...register('permanentAddress')}
                  error={!!errors.permanentAddress}
                  helperText={errors.permanentAddress?.message}
                  sx={fieldSx}
                />
              </Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>

        {/* ==================== SECTION 7: CLINICAL ==================== */}
        <Accordion
          expanded={expanded === 'clinical'}
          onChange={toggleAccordion('clinical')}
          elevation={0}
          sx={accordionSx}
        >
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <SectionIcon icon={<LocalHospital />} />
              <Box>
                <Typography sx={{ fontWeight: 700, color: '#172b4d', fontSize: '0.95rem' }}>
                  Clinical Information
                </Typography>
                <Typography sx={{ fontSize: '0.75rem', color: '#6b7b92' }}>
                  Allergy, chronic conditions, remarks
                </Typography>
              </Box>
            </Stack>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2.5}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Allergy"
                  placeholder="Known allergies (medicines, food, etc.)"
                  multiline
                  rows={2}
                  {...register('allergy')}
                  error={!!errors.allergy}
                  helperText={errors.allergy?.message}
                  sx={fieldSx}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControlLabel
                  control={<Checkbox {...register('hypertension')} />}
                  label="Hypertension"
                  sx={{ color: '#172b4d' }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControlLabel
                  control={<Checkbox {...register('diabetic')} />}
                  label="Diabetic"
                  sx={{ color: '#172b4d' }}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Remark"
                  placeholder="Any additional clinical notes"
                  multiline
                  rows={2}
                  {...register('remark')}
                  error={!!errors.remark}
                  helperText={errors.remark?.message}
                  sx={fieldSx}
                />
              </Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>

        {/* ==================== SECTION 8: EMPANELMENT ==================== */}
        <Accordion
          expanded={expanded === 'empanel'}
          onChange={toggleAccordion('empanel')}
          elevation={0}
          sx={accordionSx}
        >
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <SectionIcon icon={<WorkOutline />} />
              <Box>
                <Typography sx={{ fontWeight: 700, color: '#172b4d', fontSize: '0.95rem' }}>
                  Empanelment & Insurance
                </Typography>
                <Typography sx={{ fontSize: '0.75rem', color: '#6b7b92' }}>
                  Billing mode, insurance, corporate details
                </Typography>
              </Box>
            </Stack>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2.5}>
              <Grid item xs={12}>
                <Autocomplete
                  options={organizations.data ?? []}
                  value={organization}
                  onChange={(_event, value) => {
                    setOrganization(value)
                    setOrganizationError('')
                  }}
                  getOptionLabel={(option) => option.name}
                  isOptionEqualToValue={(option, value) => option.id === value.id}
                  loading={organizations.isLoading}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Organization"
                      required={(organizations.data?.length ?? 0) > 0}
                      error={Boolean(organizationError) || organizations.isError}
                      helperText={
                        organizationError
                        || (organizations.isError
                          ? readApiError(organizations.error, 'Could not load organizations.')
                          : 'Required when organizations exist. Cash is used when none are set up.')
                      }
                      sx={fieldSx}
                    />
                  )}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  select
                  label="Empanelment"
                  {...register('empanelment')}
                  error={!!errors.empanelment}
                  helperText={errors.empanelment?.message}
                  sx={fieldSx}
                >
                  <MenuItem value="CASH">Cash</MenuItem>
                  <MenuItem value="INSURANCE">Insurance</MenuItem>
                  <MenuItem value="CORPORATE">Corporate</MenuItem>
                </TextField>
              </Grid>
            </Grid>

            {empanelmentValue === 'INSURANCE' && (
              <Grid container spacing={2.5} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Insurance Company"
                    placeholder="Star Health / ICICI Lombard"
                    {...register('insuranceCompany')}
                    error={!!errors.insuranceCompany}
                    helperText={errors.insuranceCompany?.message}
                    sx={fieldSx}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Policy Number"
                    placeholder="Policy / Service no."
                    {...register('policyNumber')}
                    error={!!errors.policyNumber}
                    helperText={errors.policyNumber?.message}
                    sx={fieldSx}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Holder Name"
                    placeholder="Policy holder name"
                    {...register('holderName')}
                    error={!!errors.holderName}
                    helperText={errors.holderName?.message}
                    sx={fieldSx}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Relationship"
                    placeholder="Self / Spouse / Child"
                    {...register('relationship')}
                    error={!!errors.relationship}
                    helperText={errors.relationship?.message}
                    sx={fieldSx}
                  />
                </Grid>
              </Grid>
            )}

            {empanelmentValue === 'CORPORATE' && (
              <Grid container spacing={2.5} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Corporate Employee"
                    placeholder="Company name"
                    {...register('corporateEmployee')}
                    error={!!errors.corporateEmployee}
                    helperText={errors.corporateEmployee?.message}
                    sx={fieldSx}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Employee / Policy No."
                    placeholder="Employee ID"
                    {...register('policyNumber')}
                    error={!!errors.policyNumber}
                    helperText={errors.policyNumber?.message}
                    sx={fieldSx}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Rank No."
                    placeholder="Rank / Grade"
                    {...register('rankNo')}
                    error={!!errors.rankNo}
                    helperText={errors.rankNo?.message}
                    sx={fieldSx}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Relationship"
                    placeholder="Self / Spouse / Child"
                    {...register('relationship')}
                    error={!!errors.relationship}
                    helperText={errors.relationship?.message}
                    sx={fieldSx}
                  />
                </Grid>
              </Grid>
            )}

            {/* {empanelmentValue !== 'CASH' && empanelmentValue !== '' && (
              <Grid container spacing={2.5} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Amount"
                    type="number"
                    placeholder="0.00"
                    {...register('amount')}
                    error={!!errors.amount}
                    helperText={errors.amount?.message}
                    sx={fieldSx}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Net Amount"
                    type="number"
                    placeholder="0.00"
                    {...register('netAmount')}
                    error={!!errors.netAmount}
                    helperText={errors.netAmount?.message}
                    sx={fieldSx}
                  />
                </Grid>
              </Grid>
            )} */}
          </AccordionDetails>
        </Accordion>

        {/* ==================== ACTION BAR ==================== */}
        <Card
          elevation={0}
          sx={{
            borderRadius: 3,
            border: '1px solid #e5edf7',
            backgroundColor: '#ffffff',
            mt: 3,
            position: 'sticky',
            bottom: 16,
            zIndex: 10,
          }}
        >
          <CardContent sx={{ p: 2.5 }}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              justifyContent="space-between"
              alignItems={{ xs: 'stretch', sm: 'center' }}
            >
              <Box>
                <Typography variant="caption" sx={{ color: '#6b7b92', display: 'block' }}>
                  The UHID number will be auto-generated on save
                </Typography>
                <Typography variant="body2" sx={{ color: '#172b4d', fontWeight: 600 }}>
                  Format: PAT-{siteId}-XXXXXX
                </Typography>
              </Box>
              <Stack direction="row" spacing={1.5}>
                <Button
                  variant="outlined"
                  onClick={() => navigate('/patients')}
                  disabled={loading}
                  sx={{
                    textTransform: 'none',
                    borderRadius: 2,
                    borderColor: '#dbe5f0',
                    color: '#6b7b92',
                    px: 3,
                    '&:hover': { borderColor: '#2f80ff', color: '#2f80ff' },
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={loading}
                  startIcon={<Save />}
                  sx={{
                    textTransform: 'none',
                    borderRadius: 2,
                    fontWeight: 600,
                    px: 3,
                    background: 'linear-gradient(180deg, #4d95ff 0%, #2f80ff 100%)',
                    boxShadow: '0 8px 20px rgba(47,128,255,0.24)',
                    '&:hover': {
                      background: 'linear-gradient(180deg, #418cff 0%, #246fe7 100%)',
                    },
                  }}
                >
                  {loading ? 'Creating...' : 'Create UHID'}
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </form>
    </Box>
  )
}

// ==================== HELPERS ====================

function SectionIcon({ icon }: { icon: React.ReactNode }) {
  return (
    <Box
      sx={{
        display: 'grid',
        placeItems: 'center',
        width: 36,
        height: 36,
        borderRadius: 1.5,
        bgcolor: '#eef5ff',
        color: '#2f80ff',
        flexShrink: 0,
      }}
    >
      {icon}
    </Box>
  )
}

function RequiredMark() {
  return <span style={{ color: '#dc2626', marginLeft: 2 }}>*</span>
}

function DividerLabel({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1, mb: 0.5 }}>
      <Box sx={{ color: '#6b7b92', '& svg': { fontSize: 16 } }}>{icon}</Box>
      <Typography
        variant="caption"
        sx={{ color: '#6b7b92', fontWeight: 700, letterSpacing: 0.5 }}
      >
        {label.toUpperCase()}
      </Typography>
    </Stack>
  )
}

// ==================== STYLES ====================

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: 2.5,
    backgroundColor: '#ffffff',
    '& fieldset': { borderColor: '#dbe5f0' },
    '&:hover fieldset': { borderColor: '#9bbcf0' },
    '&.Mui-focused fieldset': {
      borderColor: '#2f80ff',
      borderWidth: 2,
    },
  },
  '& .MuiInputLabel-root.Mui-focused': { color: '#2f80ff' },
}

const accordionSx = {
  mb: 2,
  border: '1px solid #e5edf7',
  borderRadius: '12px !important',
  backgroundColor: '#ffffff',
  '&:before': { display: 'none' },
  '&.Mui-expanded': {
    margin: '0 0 16px 0',
    boxShadow: '0 8px 20px rgba(47,128,255,0.06)',
  },
}