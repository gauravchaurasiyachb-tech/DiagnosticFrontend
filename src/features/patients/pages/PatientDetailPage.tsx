import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  IconButton,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material'
import {
  ArrowBack,
  Edit,
  Delete,
  CheckCircle,
  LocalHospital,
  Science,
  Description,
  Person,
  Phone,
  Email,
  LocationOn,
  Cake,
  Wc,
  Badge,
  CalendarToday,
} from '@mui/icons-material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { uhidService } from '../services/uhidService'
import UhidStatusChip from '../components/UhidStatusChip'
import { patientService } from '../../diagnostic/services/patientService'
import { labOrderService } from '../../diagnostic/services/labOrderService'

interface TabPanelProps {
  children?: React.ReactNode
  index: number
  value: number
}

function TabPanel({ children, value, index }: TabPanelProps) {
  return (
    <div role="tabpanel" hidden={value !== index}>
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  )
}

export default function PatientDetailPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const queryClient = useQueryClient()
  const [tab, setTab] = useState(0)

  const {
    data: patient,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['uhid', id],
    queryFn: () => uhidService.getById(Number(id)),
    enabled: !!id,
  })

  const uhidNumber = patient?.uhidNumber ?? ''

  // Lab registration of this UHID; an error (e.g. not found) is shown as "not registered".
  const labPatient = useQuery({
    queryKey: ['labPatient', uhidNumber],
    queryFn: () => patientService.getByUhid(uhidNumber),
    enabled: !!uhidNumber,
    retry: false,
    staleTime: 0,
  })
  const labOrders = useQuery({
    queryKey: ['labOrders', 'patient', uhidNumber],
    queryFn: () => labOrderService.getByPatient(uhidNumber),
    enabled: !!uhidNumber,
    staleTime: 0,
  })

  const createLabOrder = () => navigate('/diagnostic/lab-order', { state: { uhidPatient: patient } })

  const discardMutation = useMutation({
    mutationFn: async () => {
      // Placeholder: backend discard call
      await new Promise((r) => setTimeout(r, 500))
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['uhid', id] })
      queryClient.invalidateQueries({ queryKey: ['uhids'] })
    },
  })

  if (isLoading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: 400,
        }}
      >
        <CircularProgress size={40} sx={{ color: '#2f80ff' }} />
      </Box>
    )
  }

  if (error || !patient) {
    return (
      <Box>
        <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
          Patient not found or failed to load.
        </Alert>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate('/patients')}
          sx={{ textTransform: 'none', color: '#2f80ff' }}
        >
          Back to Patients
        </Button>
      </Box>
    )
  }

  const fullName = `${patient.firstName} ${patient.lastName || ''}`.trim()
  const initials = `${patient.firstName[0] || ''}${patient.lastName?.[0] || ''}`.toUpperCase()

  return (
    <Box sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
      {/* Header with back */}
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 3 }}>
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
            Patient Details
          </Typography>
          <Typography variant="body2" sx={{ color: '#6b7b92', mt: 0.5 }}>
            Complete profile and registration history
          </Typography>
        </Box>
      </Stack>

      {/* Patient Header Card */}
      <Card
        elevation={0}
        sx={{
          borderRadius: 3,
          border: '1px solid #e5edf7',
          background:
            'linear-gradient(180deg, #ffffff 0%, #f8fafd 100%)',
          mb: 3,
        }}
      >
        <CardContent sx={{ p: 3 }}>
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} md={7}>
              <Stack direction="row" spacing={2.5} alignItems="center">
                <Avatar
                  sx={{
                    width: 72,
                    height: 72,
                    bgcolor: '#eef5ff',
                    color: '#2f80ff',
                    fontSize: '1.5rem',
                    fontWeight: 700,
                    border: '3px solid #ffffff',
                    boxShadow: '0 8px 20px rgba(47,128,255,0.16)',
                  }}
                >
                  {initials || 'P'}
                </Avatar>
                <Box>
                  <Typography
                    variant="h5"
                    fontWeight={700}
                    sx={{ color: '#172b4d', mb: 0.5 }}
                  >
                    {fullName}
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                    <Chip
                      icon={<Badge sx={{ fontSize: 14 }} />}
                      label={patient.uhidNumber}
                      size="small"
                      sx={{
                        bgcolor: '#eef5ff',
                        color: '#2f80ff',
                        fontWeight: 700,
                        fontFamily: 'monospace',
                        '& .MuiChip-icon': { color: '#2f80ff' },
                      }}
                    />
                    <UhidStatusChip status={patient.status} />
                  </Stack>
                  <Typography variant="body2" sx={{ color: '#6b7b92' }}>
                    {patient.gender} • {patient.mobile}
                    {patient.dob && ` • DOB ${new Date(patient.dob).toLocaleDateString()}`}
                  </Typography>
                </Box>
              </Stack>
            </Grid>

            <Grid item xs={12} md={5}>
              <Stack
                direction="row"
                spacing={1}
                justifyContent={{ xs: 'flex-start', md: 'flex-end' }}
                flexWrap="wrap"
              >
                <Button
                  variant="outlined"
                  startIcon={<Edit />}
                  sx={{
                    textTransform: 'none',
                    borderRadius: 2,
                    borderColor: '#dbe5f0',
                    color: '#6b7b92',
                    '&:hover': { borderColor: '#2f80ff', color: '#2f80ff' },
                  }}
                >
                  Edit
                </Button>
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<Delete />}
                  onClick={() => {
                    if (confirm('Discard this UHID?')) {
                      discardMutation.mutate()
                    }
                  }}
                  sx={{
                    textTransform: 'none',
                    borderRadius: 2,
                    borderColor: '#fecaca',
                    color: '#dc2626',
                    '&:hover': { borderColor: '#dc2626', bgcolor: '#fef2f2' },
                  }}
                >
                  Discard
                </Button>
                {patient.status === 'PENDING' && (
                  <Button
                    variant="contained"
                    startIcon={<CheckCircle />}
                    sx={{
                      textTransform: 'none',
                      borderRadius: 2,
                      fontWeight: 600,
                      background:
                        'linear-gradient(180deg, #4d95ff 0%, #2f80ff 100%)',
                      boxShadow: '0 8px 20px rgba(47,128,255,0.24)',
                      '&:hover': {
                        background:
                          'linear-gradient(180deg, #418cff 0%, #246fe7 100%)',
                      },
                    }}
                  >
                    Approve
                  </Button>
                )}
              </Stack>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Card
        elevation={0}
        sx={{
          borderRadius: 3,
          border: '1px solid #e5edf7',
          backgroundColor: '#ffffff',
        }}
      >
        <Box sx={{ borderBottom: '1px solid #eef3f9', px: 2 }}>
          <Tabs
            value={tab}
            onChange={(_, v) => setTab(v)}
            sx={{
              '& .MuiTab-root': {
                textTransform: 'none',
                fontWeight: 600,
                fontSize: '0.9rem',
                color: '#6b7b92',
                '&.Mui-selected': { color: '#2f80ff' },
              },
              '& .MuiTabs-indicator': {
                backgroundColor: '#2f80ff',
                height: 3,
                borderRadius: '3px 3px 0 0',
              },
            }}
          >
            <Tab icon={<Person sx={{ fontSize: 18 }} />} iconPosition="start" label="Overview" />
            <Tab icon={<LocalHospital sx={{ fontSize: 18 }} />} iconPosition="start" label="Registrations" />
            <Tab icon={<Science sx={{ fontSize: 18 }} />} iconPosition="start" label="Lab Orders" />
            <Tab icon={<Description sx={{ fontSize: 18 }} />} iconPosition="start" label="Documents" />
          </Tabs>
        </Box>

        <CardContent sx={{ p: 3 }}>
          {/* Tab 1 — Overview */}
          <TabPanel value={tab} index={0}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <InfoSection title="Personal Information" icon={<Person />}>
                  <InfoRow icon={<Person />} label="Full Name" value={fullName} />
                  <InfoRow icon={<Wc />} label="Gender" value={patient.gender} />
                  <InfoRow
                    icon={<Cake />}
                    label="Date of Birth"
                    value={
                      patient.dob
                        ? new Date(patient.dob).toLocaleDateString()
                        : '—'
                    }
                  />
                </InfoSection>
              </Grid>

              <Grid item xs={12} md={6}>
                <InfoSection title="Contact Information" icon={<Phone />}>
                  <InfoRow icon={<Phone />} label="Mobile" value={patient.mobile} />
                  <InfoRow icon={<Email />} label="Email" value={patient.email || '—'} />
                </InfoSection>
              </Grid>

              <Grid item xs={12}>
                <InfoSection title="Address" icon={<LocationOn />}>
                  <InfoRow
                    icon={<LocationOn />}
                    label="Address"
                    value={patient.address || '—'}
                  />
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={4}>
                      <InfoRow icon={<LocationOn />} label="City" value={patient.city || '—'} />
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <InfoRow icon={<LocationOn />} label="State" value={patient.state || '—'} />
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <InfoRow icon={<LocationOn />} label="Pincode" value={patient.pincode || '—'} />
                    </Grid>
                  </Grid>
                </InfoSection>
              </Grid>

              <Grid item xs={12}>
                <InfoSection title="Record Metadata" icon={<CalendarToday />}>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <InfoRow
                        icon={<CalendarToday />}
                        label="Created On"
                        value={new Date(patient.createdAt).toLocaleString()}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <InfoRow
                        icon={<CalendarToday />}
                        label="Last Updated"
                        value={new Date(patient.updatedAt).toLocaleString()}
                      />
                    </Grid>
                  </Grid>
                </InfoSection>
              </Grid>
            </Grid>
          </TabPanel>

          {/* Tab 2 — Registrations */}
          <TabPanel value={tab} index={1}>
            {labPatient.isLoading ? (
              <CircularProgress size={28} />
            ) : labPatient.data ? (
              <InfoSection title="Lab Registration" icon={<Science />}>
                <InfoRow icon={<Badge />} label="UHID" value={labPatient.data.uhid} />
                <InfoRow icon={<Person />} label="Name" value={`${labPatient.data.firstName} ${labPatient.data.lastName || ''}`.trim()} />
                <InfoRow icon={<Phone />} label="Mobile" value={labPatient.data.mobile || '—'} />
                <InfoRow icon={<LocalHospital />} label="Patient Type" value={labPatient.data.patientType || '—'} />
              </InfoSection>
            ) : (
              <EmptyTab
                icon={<LocalHospital sx={{ fontSize: 48 }} />}
                title="No registrations yet"
                description="OPD, IPD, Emergency and Lab registrations for this patient will appear here."
                actionLabel="Register OPD"
                onAction={() => navigate('/opd/registration')}
              />
            )}
          </TabPanel>

          {/* Tab 3 — Lab Orders */}
          <TabPanel value={tab} index={2}>
            {labOrders.isLoading ? (
              <CircularProgress size={28} />
            ) : labOrders.isError ? (
              <Alert severity="error">Lab orders could not be loaded.</Alert>
            ) : labOrders.data?.length ? (
              <Stack spacing={1.5}>
                <Button variant="contained" onClick={createLabOrder} sx={{ alignSelf: 'flex-end', textTransform: 'none', borderRadius: 2 }}>
                  Create Lab Order
                </Button>
                {labOrders.data.map((order) => (
                  <Stack
                    key={order.id}
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    spacing={1}
                    sx={{ p: 2, border: '1px solid #eef3f9', borderRadius: 2, bgcolor: '#fafcff' }}
                  >
                    <Box>
                      <Typography variant="body2" fontWeight={700} sx={{ color: '#172b4d' }}>{order.orderNumber}</Typography>
                      <Typography variant="caption" sx={{ color: '#6b7b92' }}>
                        {new Date(order.createdAt).toLocaleString()} • {order.tests?.map((t) => t.testName).join(', ')}
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Typography variant="body2" fontWeight={700}>₹{order.netAmount}</Typography>
                      <Chip size="small" label={order.status} />
                    </Stack>
                  </Stack>
                ))}
              </Stack>
            ) : (
              <EmptyTab
                icon={<Science sx={{ fontSize: 48 }} />}
                title="No lab orders"
                description="Diagnostic lab orders for this patient will appear here."
                actionLabel="Create Lab Order"
                onAction={createLabOrder}
              />
            )}
          </TabPanel>

          {/* Tab 4 — Documents */}
          <TabPanel value={tab} index={3}>
            <EmptyTab
              icon={<Description sx={{ fontSize: 48 }} />}
              title="No documents"
              description="Scanned reports, IDs, and other documents will appear here."
            />
          </TabPanel>
        </CardContent>
      </Card>
    </Box>
  )
}

// --- Sub-components ---

function InfoSection({
  title,
  icon,
  children,
}: {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <Box
      sx={{
        borderRadius: 2.5,
        border: '1px solid #eef3f9',
        backgroundColor: '#fafcff',
        p: 2.5,
        height: '100%',
      }}
    >
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
        <Box
          sx={{
            display: 'grid',
            placeItems: 'center',
            width: 28,
            height: 28,
            borderRadius: 1.5,
            bgcolor: '#eef5ff',
            color: '#2f80ff',
            '& svg': { fontSize: 16 },
          }}
        >
          {icon}
        </Box>
        <Typography
          variant="caption"
          sx={{ color: '#6b7b92', fontWeight: 700, letterSpacing: 0.5 }}
        >
          {title.toUpperCase()}
        </Typography>
      </Stack>
      <Stack spacing={1.5}>
        {children}
      </Stack>
    </Box>
  )
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: string
}) {
  return (
    <Box>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.25 }}>
        <Box sx={{ color: '#6b7b92', '& svg': { fontSize: 14 } }}>{icon}</Box>
        <Typography
          variant="caption"
          sx={{ color: '#6b7b92', fontWeight: 500 }}
        >
          {label}
        </Typography>
      </Stack>
      <Typography
        variant="body2"
        sx={{ color: '#172b4d', fontWeight: 600, pl: 2.5 }}
      >
        {value}
      </Typography>
    </Box>
  )
}

function EmptyTab({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
}) {
  return (
    <Box sx={{ textAlign: 'center', py: 6 }}>
      <Box
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 88,
          height: 88,
          borderRadius: '50%',
          bgcolor: '#eef5ff',
          color: '#2f80ff',
          mb: 2,
        }}
      >
        {icon}
      </Box>
      <Typography variant="h6" sx={{ color: '#172b4d', fontWeight: 600 }}>
        {title}
      </Typography>
      <Typography
        variant="body2"
        sx={{ color: '#6b7b92', mt: 1, mb: 3, maxWidth: 400, mx: 'auto' }}
      >
        {description}
      </Typography>
      {actionLabel && onAction && (
        <Button
          variant="contained"
          onClick={onAction}
          sx={{
            textTransform: 'none',
            borderRadius: 2,
            fontWeight: 600,
            background: 'linear-gradient(180deg, #4d95ff 0%, #2f80ff 100%)',
            boxShadow: '0 8px 20px rgba(47,128,255,0.24)',
            '&:hover': {
              background: 'linear-gradient(180deg, #418cff 0%, #246fe7 100%)',
            },
          }}
        >
          {actionLabel}
        </Button>
      )}
    </Box>
  )
}