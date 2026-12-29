import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import {
  AppRegistration,
  ArrowBack,
  Badge,
  ContactEmergency,
  DeleteOutline,
  EditOutlined,
  ExpandMore,
  LocalHospital,
  LocationOn,
  Person,
  Phone,
  Save,
} from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { useAppContextStore } from '../../context/store/appContextStore'
import {
  patientRegistrationService,
  type PatientCareType,
  type PatientRegistration,
  type PatientRegistrationPayload,
} from '../services/patientRegistrationService'
import { readApiError, readApiFieldErrors } from '../../../shared/services/apiError'

interface Draft {
  registrationType: PatientCareType
  firstName: string
  lastName: string
  gender: 'MALE' | 'FEMALE' | 'OTHER'
  dateOfBirth: string
  mobile: string
  email: string
  guardianName: string
  emergencyContactName: string
  emergencyContactMobile: string
  address: string
  city: string
  pincode: string
  registrationDateTime: string
  department: string
  consultantName: string
  chiefComplaint: string
  admissionReason: string
  ward: string
  bed: string
  triageLevel: string
  referredBy: string
}

const emptyDraft = (): Draft => ({
  registrationType: 'OPD',
  firstName: '',
  lastName: '',
  gender: 'MALE',
  dateOfBirth: '',
  mobile: '',
  email: '',
  guardianName: '',
  emergencyContactName: '',
  emergencyContactMobile: '',
  address: '',
  city: '',
  pincode: '',
  registrationDateTime: '',
  department: '',
  consultantName: '',
  chiefComplaint: '',
  admissionReason: '',
  ward: '',
  bed: '',
  triageLevel: '',
  referredBy: '',
})

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: 2.5,
    backgroundColor: '#ffffff',
    '& fieldset': { borderColor: '#dbe5f0' },
    '&:hover fieldset': { borderColor: '#9bbcf0' },
    '&.Mui-focused fieldset': { borderColor: '#2f80ff', borderWidth: 2 },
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

export default function PatientRegistrationPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const siteId = useAppContextStore((state) => state.selectedSite?.id || '')
  const financialYear = useAppContextStore((state) => state.financialYear || '')
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [editing, setEditing] = useState<PatientRegistration | null>(null)
  const [expanded, setExpanded] = useState('type')
  const [pageError, setPageError] = useState('')
  const [pageSuccess, setPageSuccess] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const registrations = useQuery({
    queryKey: ['patient-registrations', siteId],
    queryFn: () => patientRegistrationService.search(siteId),
    enabled: Boolean(siteId),
  })

  const save = useMutation({
    mutationFn: (payload: PatientRegistrationPayload) => editing
      ? patientRegistrationService.update(editing.id, payload)
      : patientRegistrationService.create(payload),
    onSuccess: async (item) => {
      await queryClient.invalidateQueries({ queryKey: ['patient-registrations', siteId] })
      setEditing(null)
      setDraft(emptyDraft())
      setExpanded('type')
      setPageError('')
      setFieldErrors({})
      const uhidNote = !item.uhidNumber
        ? ''
        : editing
          ? ' UHID ' + item.uhidNumber + '.'
          : item.uhidLinkedExisting
            ? ' Linked to existing UHID ' + item.uhidNumber + '.'
            : ' New UHID ' + item.uhidNumber + ' generated and linked.'
      setPageSuccess('Registration ' + item.registrationNumber + ' saved.' + uhidNote)
    },
    onError: (error: unknown) => {
      setFieldErrors(readApiFieldErrors(error))
      setPageError(readApiError(error, 'Could not save registration.'))
      const firstField = Object.keys(readApiFieldErrors(error))[0]
      if (firstField) setExpanded(sectionForField(firstField))
    },
  })

  const discard = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => patientRegistrationService.discard(id, reason),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['patient-registrations', siteId] })
      setPageError('')
      setPageSuccess('Registration discarded.')
    },
    onError: (error: unknown) => setPageError(readApiError(error, 'Could not discard registration.')),
  })

  const toggleAccordion = (panel: string) => (_: unknown, isExpanded: boolean) => {
    setExpanded(isExpanded ? panel : '')
  }

  const setField = (field: keyof Draft, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const input = (label: string, field: keyof Draft, type = 'text', required = false) => (
    <TextField
      fullWidth
      label={label}
      size="small"
      type={type}
      required={required}
      value={draft[field]}
      onChange={(event) => setField(field, event.target.value)}
      error={Boolean(fieldErrors[field])}
      helperText={fieldErrors[field] || ' '}
      InputLabelProps={type === 'date' || type === 'datetime-local' ? { shrink: true } : undefined}
      sx={fieldSx}
    />
  )

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPageError('')
    setPageSuccess('')
    if (!siteId || !financialYear) {
      setPageError('Select a site and financial year first.')
      return
    }
    const nextErrors = validateRegistration(draft)
    setFieldErrors(nextErrors)
    const firstField = Object.keys(nextErrors)[0]
    if (firstField) {
      setExpanded(sectionForField(firstField))
      setPageError(Object.values(nextErrors).join(' · '))
      return
    }
    setPageError('')

    const localDateTime = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 19)
    const payload: PatientRegistrationPayload = {
      ...draft,
      siteId,
      financialYear,
      dateOfBirth: draft.dateOfBirth || undefined,
      registrationDateTime: draft.registrationDateTime || localDateTime,
      mobile: draft.mobile.trim(),
      email: draft.email || undefined,
      guardianName: draft.guardianName || undefined,
      emergencyContactName: draft.emergencyContactName || undefined,
      emergencyContactMobile: draft.emergencyContactMobile || undefined,
      address: draft.address || undefined,
      city: draft.city || undefined,
      pincode: draft.pincode || undefined,
      department: draft.department || undefined,
      consultantName: draft.consultantName || undefined,
      chiefComplaint: draft.chiefComplaint || undefined,
      admissionReason: draft.admissionReason || undefined,
      ward: draft.ward || undefined,
      bed: draft.bed || undefined,
      triageLevel: draft.triageLevel || undefined,
      referredBy: draft.referredBy || undefined,
    }
    save.mutate(payload)
  }

  const edit = (item: PatientRegistration) => {
    setEditing(item)
    setPageError('')
    setPageSuccess('')
    setExpanded('type')
    setDraft({
      registrationType: item.registrationType,
      firstName: item.firstName,
      lastName: item.lastName || '',
      gender: item.gender,
      dateOfBirth: item.dateOfBirth || '',
      mobile: item.mobile || '',
      email: item.email || '',
      guardianName: item.guardianName || '',
      emergencyContactName: item.emergencyContactName || '',
      emergencyContactMobile: item.emergencyContactMobile || '',
      address: item.address || '',
      city: item.city || '',
      pincode: item.pincode || '',
      registrationDateTime: item.registrationDateTime?.slice(0, 16) || '',
      department: item.department || '',
      consultantName: item.consultantName || '',
      chiefComplaint: item.chiefComplaint || '',
      admissionReason: item.admissionReason || '',
      ward: item.ward || '',
      bed: item.bed || '',
      triageLevel: item.triageLevel || '',
      referredBy: item.referredBy || '',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const discardItem = (item: PatientRegistration) => {
    const reason = window.prompt('Reason for discarding this registration?')
    if (reason?.trim()) discard.mutate({ id: item.id, reason: reason.trim() })
  }

  const cancelEdit = () => {
    setEditing(null)
    setDraft(emptyDraft())
    setPageError('')
    setPageSuccess('')
  }

  return (
    <Box sx={{ p: { xs: 1, sm: 1.5, md: 2 } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <IconButton onClick={() => navigate('/patients')} sx={{ bgcolor: '#eef5ff', color: '#2f80ff', '&:hover': { bgcolor: '#dceaff' } }}>
            <ArrowBack />
          </IconButton>
          <Box>
            <Typography variant="h5" fontWeight={700} sx={{ color: '#172b4d' }}>Patient Registration</Typography>
            <Typography variant="body2" sx={{ color: '#6b7b92', mt: 0.5 }}>Register a patient for IPD, OPD, or Emergency care</Typography>
          </Box>
        </Stack>
        <Chip icon={<Badge sx={{ fontSize: 16 }} />} label={'Site: ' + (siteId || 'Not selected')} sx={{ bgcolor: '#eef5ff', color: '#2f80ff', fontWeight: 600, '& .MuiChip-icon': { color: '#2f80ff' } }} />
      </Box>

      {!siteId || !financialYear ? <Alert severity="warning" sx={{ mb: 3, borderRadius: 2 }}>Select a site and financial year first.</Alert> : null}
      {pageError ? <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>{pageError}</Alert> : null}
      {pageSuccess ? <Alert severity="success" sx={{ mb: 3, borderRadius: 2 }}>{pageSuccess}</Alert> : null}

      <form onSubmit={submit}>
        <Accordion expanded={expanded === 'type'} onChange={toggleAccordion('type')} elevation={0} sx={accordionSx}>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <SectionHeading icon={<AppRegistration />} title="Registration Type" subtitle="Choose the care type and registration time" />
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2.5}>
              <Grid item xs={12} sm={6}>
                <TextField select fullWidth label="Registration Type" size="small" value={draft.registrationType} onChange={(event) => setField('registrationType', event.target.value)} sx={fieldSx}>
                  <MenuItem value="IPD">IPD — Inpatient</MenuItem>
                  <MenuItem value="OPD">OPD — Outpatient</MenuItem>
                  <MenuItem value="EMERGENCY">Emergency</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>{input('Registration Date & Time', 'registrationDateTime', 'datetime-local')}</Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>

        <Accordion expanded={expanded === 'patient'} onChange={toggleAccordion('patient')} elevation={0} sx={accordionSx}>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <SectionHeading icon={<Person />} title="Patient Details" subtitle="Patient name, gender, and date of birth" />
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2.5}>
              <Grid item xs={12} sm={4}>{input('First Name', 'firstName', 'text', true)}</Grid>
              <Grid item xs={12} sm={4}>{input('Last Name', 'lastName')}</Grid>
              <Grid item xs={12} sm={4}>
                <TextField select fullWidth label="Gender" size="small" required value={draft.gender} onChange={(event) => setField('gender', event.target.value)} error={Boolean(fieldErrors.gender)} helperText={fieldErrors.gender || ' '} sx={fieldSx}>
                  <MenuItem value="MALE">Male</MenuItem><MenuItem value="FEMALE">Female</MenuItem><MenuItem value="OTHER">Other</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>{input('Date of Birth', 'dateOfBirth', 'date')}</Grid>
              <Grid item xs={12} sm={6}>{input('Guardian Name', 'guardianName')}</Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>

        <Accordion expanded={expanded === 'contact'} onChange={toggleAccordion('contact')} elevation={0} sx={accordionSx}>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <SectionHeading icon={<Phone />} title="Contact Information" subtitle="Phone, email, and emergency contact" />
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2.5}>
              <Grid item xs={12} sm={6}>{input('Mobile Number', 'mobile', 'text', true)}</Grid>
              <Grid item xs={12} sm={6}>{input('Email Address', 'email', 'email')}</Grid>
              <Grid item xs={12}><SectionDivider icon={<ContactEmergency />} label="Emergency Contact" /></Grid>
              <Grid item xs={12} sm={6}>{input('Contact Name', 'emergencyContactName')}</Grid>
              <Grid item xs={12} sm={6}>{input('Contact Mobile', 'emergencyContactMobile')}</Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>

        <Accordion expanded={expanded === 'address'} onChange={toggleAccordion('address')} elevation={0} sx={accordionSx}>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <SectionHeading icon={<LocationOn />} title="Address" subtitle="Current patient address" />
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2.5}>
              <Grid item xs={12}>{input('Address', 'address')}</Grid>
              <Grid item xs={12} sm={6}>{input('City', 'city')}</Grid>
              <Grid item xs={12} sm={6}>{input('Pincode', 'pincode')}</Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>

        <Accordion expanded={expanded === 'care'} onChange={toggleAccordion('care')} elevation={0} sx={accordionSx}>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <SectionHeading icon={<LocalHospital />} title={draft.registrationType + ' Details'} subtitle="Details required for the selected care type" />
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2.5}>
              {draft.registrationType === 'IPD' ? <>
                <Grid item xs={12} sm={6}>{input('Ward', 'ward', 'text', true)}</Grid>
                <Grid item xs={12} sm={6}>{input('Bed', 'bed')}</Grid>
                <Grid item xs={12} sm={6}>{input('Department', 'department')}</Grid>
                <Grid item xs={12} sm={6}>{input('Consultant', 'consultantName')}</Grid>
                <Grid item xs={12}>{input('Admission Reason', 'admissionReason', 'text', true)}</Grid>
              </> : null}
              {draft.registrationType === 'OPD' ? <>
                <Grid item xs={12} sm={6}>{input('Department', 'department', 'text', true)}</Grid>
                <Grid item xs={12} sm={6}>{input('Consultant', 'consultantName')}</Grid>
                <Grid item xs={12} sm={6}>{input('Referred By', 'referredBy')}</Grid>
                <Grid item xs={12}>{input('Chief Complaint', 'chiefComplaint')}</Grid>
              </> : null}
              {draft.registrationType === 'EMERGENCY' ? <>
                <Grid item xs={12} sm={6}>
                  <TextField select required fullWidth label="Triage Level" size="small" value={draft.triageLevel} onChange={(event) => setField('triageLevel', event.target.value)} error={Boolean(fieldErrors.triageLevel)} helperText={fieldErrors.triageLevel || ' '} sx={fieldSx}>
                    <MenuItem value="IMMEDIATE">Immediate</MenuItem><MenuItem value="URGENT">Urgent</MenuItem>
                    <MenuItem value="LESS_URGENT">Less Urgent</MenuItem><MenuItem value="NON_URGENT">Non-Urgent</MenuItem>
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>{input('Attending Consultant', 'consultantName')}</Grid>
                <Grid item xs={12} sm={6}>{input('Referred By', 'referredBy')}</Grid>
                <Grid item xs={12}>{input('Emergency Complaint', 'chiefComplaint', 'text', true)}</Grid>
              </> : null}
            </Grid>
          </AccordionDetails>
        </Accordion>

        <Card elevation={0} sx={{ borderRadius: 3, border: '1px solid #e5edf7', backgroundColor: '#ffffff', mt: 3, position: 'sticky', bottom: 16, zIndex: 10 }}>
          <CardContent sx={{ p: 2.5 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }}>
              <Box>
                <Typography variant="caption" sx={{ color: '#6b7b92', display: 'block' }}>An existing UHID is linked when name and mobile match. Otherwise a new UHID is generated.</Typography>
                <Typography variant="body2" sx={{ color: '#172b4d', fontWeight: 600 }}>Format: REG-{siteId || 'SITE'}-{financialYear || 'YEAR'}-XXXXXX</Typography>
              </Box>
              <Stack direction="row" spacing={1.5}>
                {editing ? <Button variant="outlined" onClick={cancelEdit} disabled={save.isPending} sx={{ textTransform: 'none', borderRadius: 2, px: 3 }}>Cancel</Button> : <Button variant="outlined" onClick={() => navigate('/patients')} sx={{ textTransform: 'none', borderRadius: 2, px: 3, borderColor: '#dbe5f0', color: '#6b7b92' }}>Cancel</Button>}
                <Button type="submit" variant="contained" disabled={save.isPending || !siteId || !financialYear} startIcon={save.isPending ? <CircularProgress size={16} color="inherit" /> : <Save />} sx={{ textTransform: 'none', borderRadius: 2, fontWeight: 600, px: 3, background: 'linear-gradient(180deg, #4d95ff 0%, #2f80ff 100%)', boxShadow: '0 8px 20px rgba(47,128,255,0.24)', '&:hover': { background: 'linear-gradient(180deg, #418cff 0%, #246fe7 100%)' } }}>
                  {save.isPending ? 'Saving...' : editing ? 'Save Changes' : 'Create Registration'}
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </form>

      <Card elevation={0} sx={{ borderRadius: 3, border: '1px solid #e5edf7', backgroundColor: '#ffffff', mt: 3 }}>
        <CardContent sx={{ p: { xs: 2, md: 3 } }}>
          <Typography variant="h6" fontWeight={700} sx={{ color: '#172b4d', mb: 2 }}>Registrations</Typography>
          {registrations.isLoading ? <CircularProgress size={24} /> : null}
          {registrations.isError ? <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>{readApiError(registrations.error, 'Could not load registrations.')}</Alert> : null}
          <Stack spacing={1.25}>
            {registrations.data?.content.map((item) => (
              <Box key={item.id} sx={{ border: '1px solid #e5edf7', borderRadius: 2, p: 1.5 }}>
                <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ xs: 'stretch', md: 'center' }} justifyContent="space-between" gap={1}>
                  <Box>
                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                      <Typography fontWeight={700} sx={{ color: '#172b4d' }}>{item.firstName} {item.lastName || ''}</Typography>
                      <Chip size="small" label={item.registrationType} color={item.registrationType === 'EMERGENCY' ? 'error' : 'primary'} />
                      {item.isDiscarded ? <Chip size="small" label="Discarded" /> : null}
                    </Stack>
                    <Typography variant="body2" sx={{ color: '#6b7b92' }}>{item.registrationNumber} · UHID {item.uhidNumber || 'not linked'} · {item.mobile || 'No mobile'} · {item.department || item.ward || item.triageLevel || ''}</Typography>
                  </Box>
                  <Stack direction="row" justifyContent="flex-end">
                    <IconButton aria-label="Edit registration" disabled={item.isDiscarded} onClick={() => edit(item)} sx={{ color: '#2f80ff' }}><EditOutlined /></IconButton>
                    <IconButton aria-label="Discard registration" color="error" disabled={item.isDiscarded || discard.isPending} onClick={() => discardItem(item)}><DeleteOutline /></IconButton>
                  </Stack>
                </Stack>
              </Box>
            ))}
            {!registrations.isLoading && !registrations.data?.content.length ? <Typography variant="body2" sx={{ color: '#6b7b92' }}>No registrations yet.</Typography> : null}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  )
}

function SectionHeading({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle: string }) {
  return (
    <Stack direction="row" spacing={1.5} alignItems="center">
      <Box sx={{ display: 'grid', placeItems: 'center', width: 36, height: 36, borderRadius: 1.5, bgcolor: '#eef5ff', color: '#2f80ff', flexShrink: 0 }}>{icon}</Box>
      <Box>
        <Typography sx={{ fontWeight: 700, color: '#172b4d', fontSize: '0.95rem' }}>{title}</Typography>
        <Typography sx={{ fontSize: '0.75rem', color: '#6b7b92' }}>{subtitle}</Typography>
      </Box>
    </Stack>
  )
}

function SectionDivider({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1, mb: 0.5 }}>
      <Box sx={{ color: '#6b7b92', '& svg': { fontSize: 16 } }}>{icon}</Box>
      <Typography variant="caption" sx={{ color: '#6b7b92', fontWeight: 700, letterSpacing: 0.5 }}>{label.toUpperCase()}</Typography>
    </Stack>
  )
}

function sectionForField(field: string) {
  if (['firstName', 'lastName', 'gender', 'dateOfBirth', 'guardianName'].includes(field)) return 'patient'
  if (['mobile', 'email', 'emergencyContactName', 'emergencyContactMobile'].includes(field)) return 'contact'
  if (['address', 'city', 'pincode'].includes(field)) return 'address'
  return 'care'
}

function validateRegistration(draft: Draft): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!draft.firstName.trim()) errors.firstName = 'First name is required'
  else if (draft.firstName.trim().length > 50) errors.firstName = 'First name must be at most 50 characters'
  if (draft.lastName.trim().length > 50) errors.lastName = 'Last name must be at most 50 characters'
  if (!draft.mobile.trim()) errors.mobile = 'Mobile is required so a UHID can be linked or created'
  else if (!/^[0-9]{10}$/.test(draft.mobile.trim())) errors.mobile = 'Mobile must be 10 digits'
  if (draft.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) errors.email = 'Invalid email'
  if (draft.emergencyContactMobile.trim() && !/^[0-9]{10}$/.test(draft.emergencyContactMobile.trim())) {
    errors.emergencyContactMobile = 'Emergency contact must be 10 digits'
  }
  if (draft.pincode.trim() && !/^[0-9]{6}$/.test(draft.pincode.trim())) errors.pincode = 'Pincode must be 6 digits'
  if (draft.registrationType === 'IPD') {
    if (!draft.ward.trim()) errors.ward = 'Ward is required for IPD registration'
    if (!draft.admissionReason.trim()) errors.admissionReason = 'Admission reason is required for IPD registration'
  }
  if (draft.registrationType === 'OPD' && !draft.department.trim()) errors.department = 'Department is required for OPD registration'
  if (draft.registrationType === 'EMERGENCY') {
    if (!draft.triageLevel) errors.triageLevel = 'Triage level is required for emergency registration'
    if (!draft.chiefComplaint.trim()) errors.chiefComplaint = 'Emergency complaint is required'
  }
  return errors
}
