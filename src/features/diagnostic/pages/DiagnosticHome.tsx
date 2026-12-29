import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  LinearProgress,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import {
  AssignmentRounded,
  BiotechRounded,
  CheckCircleRounded,
  GroupsRounded,
  HourglassTopRounded,
  PersonAddAlt1Rounded,
  RefreshRounded,
  ScienceRounded,
  ArrowForwardRounded,
  FactCheckRounded,
} from '@mui/icons-material'
import { useQuery } from '@tanstack/react-query'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'

import { useAppContextStore } from '../../context/store/appContextStore'
import { labOrderService } from '../services/labOrderService'
import { readApiError } from '../../../shared/services/apiError'
import type { LabOrder } from '../types/lab.types'
import { navyBand } from '../components/pageTheme'
import { useAuthStore } from '../../auth/store/authStore'
import { UserRole } from '../../../shared/enums/roles'

const C = {
  primary: '#2F80FF',
  navy: '#17325C',
  text: '#405674',
  muted: '#788BA5',
  border: '#E6EDF6',
  background: '#F5F8FD',
  blueBg: '#EDF4FF',
  green: '#16A36A',
  greenBg: '#EAF8F1',
  orange: '#E9A23B',
  orangeBg: '#FFF6E8',
  purple: '#8560D9',
  purpleBg: '#F3EEFF',
  red: '#E05252',
  redBg: '#FFF0F0',
}

const STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  REGISTERED: { label: 'Registered', color: C.orange, bg: C.orangeBg },
  COLLECTED: { label: 'Collected', color: C.primary, bg: C.blueBg },
  PROCESSING: { label: 'Processing', color: C.purple, bg: C.purpleBg },
  VALIDATED: { label: 'Validated', color: C.green, bg: C.greenBg },
  APPROVED: { label: 'Approved', color: C.green, bg: C.greenBg },
  RELEASED: { label: 'Released', color: C.green, bg: C.greenBg },
  CANCELLED: { label: 'Cancelled', color: C.muted, bg: '#F0F3F7' },
}

const workflow = [
  { label: 'Patient Registration', path: '/diagnostic/patient-registration', icon: PersonAddAlt1Rounded, color: C.primary },
  { label: 'Lab Orders', path: '/diagnostic/lab-order', icon: AssignmentRounded, color: '#0D9488' },
  { label: 'Sample Collection', path: '/diagnostic/sample-collection', icon: BiotechRounded, color: C.orange },
  { label: 'Receive in Lab', path: '/diagnostic/receive-in-lab', icon: ScienceRounded, color: C.purple },
  { label: 'Result Entry', path: '/diagnostic/manual-results', icon: FactCheckRounded, color: '#D97745' },
  { label: 'Approval & Reports', path: '/diagnostic/dispatch', icon: CheckCircleRounded, color: C.green },
]

const panelSx = {
  border: `1px solid ${C.border}`,
  borderRadius: 3,
  boxShadow: '0 5px 20px rgba(23, 50, 92, 0.045)',
  background: '#FFFFFF',
}

// Local date as YYYY-MM-DD.
const isoDay = (date: Date) => date.toLocaleDateString('en-CA')

function rangeFor(key: 'today' | 'week' | 'month') {
  const now = new Date()
  const start = new Date(now)
  if (key === 'week') start.setDate(now.getDate() - 6)
  if (key === 'month') start.setDate(1)
  return { from: isoDay(start), to: isoDay(now) }
}

const RANGES = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: '7 Days' },
  { key: 'month', label: 'Month' },
] as const

function getStatus(status: string) {
  return STATUS_META[status] ?? {
    label: status.split('_').join(' '),
    color: C.muted,
    bg: '#F0F3F7',
  }
}

function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
  bg,
}: {
  title: string
  value: number
  subtitle: string
  icon: React.ElementType
  color: string
  bg: string
}) {
  return (
    <Card elevation={0} sx={{ ...panelSx, height: '100%', transition: '0.2s', '&:hover': { transform: 'translateY(-3px)', boxShadow: '0 10px 25px rgba(23,50,92,.09)' } }}>
      <CardContent sx={{ p: 2.3, '&:last-child': { pb: 2.3 } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography fontSize={13} fontWeight={600} color={C.muted}>{title}</Typography>
          <Box sx={{ width: 42, height: 42, borderRadius: 2, bgcolor: bg, color, display: 'grid', placeItems: 'center' }}>
            <Icon />
          </Box>
        </Stack>
        <Typography sx={{ fontSize: 29, fontWeight: 800, color: C.navy, mt: 1.4, lineHeight: 1.2 }}>
          {value.toLocaleString()}
        </Typography>
        <Typography fontSize={12} color={C.muted} mt={0.6}>{subtitle}</Typography>
      </CardContent>
    </Card>
  )
}

export default function DiagnosticHome() {
  const navigate = useNavigate()

  const { selectedSite, financialYear } = useAppContextStore((state) => ({
    selectedSite: state.selectedSite,
    financialYear: state.financialYear,
  }))

  const {
    data: allOrders = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery<LabOrder[]>({
    queryKey: ['diagnosticOrders', selectedSite?.id],
    queryFn: () => labOrderService.getAll(),
    staleTime: 30_000,
  })

  const [range, setRange] = useState(() => rangeFor('today'))

  // Every dashboard figure uses only the orders inside the selected dates.
  const orders = useMemo(
    () =>
      allOrders.filter((o) => {
        const day = o.createdAt?.slice(0, 10) ?? ''
        return day >= range.from && day <= range.to
      }),
    [allOrders, range],
  )

  const summary = useMemo(() => {
    const patientIds = new Set(
      orders.map((order) => order.patientUhid).filter(Boolean),
    )

    const totalTests = orders.reduce(
      (sum, order) => sum + (order.tests?.length ?? 0),
      0,
    )

    return {
      patients: patientIds.size,
      orders: orders.length,
      tests: totalTests,
      pendingCollection: orders.filter((o) => o.status === 'REGISTERED').length,
      collected: orders.filter((o) => o.status === 'COLLECTED').length,
      processing: orders.filter((o) => o.status === 'PROCESSING').length,
      awaitingApproval: orders.filter((o) => o.status === 'VALIDATED').length,
      completed: orders.filter((o) => ['APPROVED', 'RELEASED'].includes(o.status)).length,
    }
  }, [orders])

  const stageData = [
    { label: 'Registered', value: summary.pendingCollection, color: C.orange },
    { label: 'Sample Collected', value: summary.collected, color: C.primary },
    { label: 'Processing', value: summary.processing, color: C.purple },
    { label: 'Awaiting Approval', value: summary.awaitingApproval, color: '#D97745' },
    { label: 'Completed', value: summary.completed, color: C.green },
  ]

  const recentOrders = useMemo(
    () =>
      [...orders]
        .sort((a, b) => {
          const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0
          const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0
          return dateB - dateA
        })
        .slice(0, 6),
    [orders],
  )

  const isAdmin = useAuthStore((state) => state.user?.role === UserRole.ADMIN)

  // Billed amount for the selected site and dates; cancelled orders are excluded.
  const billing = useMemo(() => {
    const list = orders.filter(
      (o) => o.siteId === selectedSite?.id && o.status !== 'CANCELLED',
    )
    const modes: Record<string, number> = {}
    let gross = 0
    let discount = 0
    let net = 0
    list.forEach((o) => {
      gross += o.totalAmount ?? 0
      discount += o.discount ?? 0
      net += o.netAmount ?? 0
      modes[o.paymentMode] = (modes[o.paymentMode] ?? 0) + (o.netAmount ?? 0)
    })
    return { count: list.length, gross, discount, net, modes: Object.entries(modes) }
  }, [orders, selectedSite?.id])

  const today = rangeFor('today')
  const isToday = range.from === today.from && range.to === today.to

  const rupees = (value: number) => `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

  // Day-wise net billing. A single selected day shows the 7 days ending on it.
  const chart = useMemo(() => {
    const totals = new Map<string, number>()
    allOrders.forEach((o) => {
      if (o.siteId !== selectedSite?.id || o.status === 'CANCELLED') return
      const day = o.createdAt?.slice(0, 10) ?? ''
      totals.set(day, (totals.get(day) ?? 0) + (o.netAmount ?? 0))
    })
    const end = new Date(`${range.to}T00:00:00`)
    const cursor = new Date(`${range.from}T00:00:00`)
    if (range.from === range.to) cursor.setDate(cursor.getDate() - 6)
    const days: { day: string; amount: number }[] = []
    while (cursor <= end && days.length < 366) {
      const key = isoDay(cursor)
      days.push({ day: `${key.slice(8)}/${key.slice(5, 7)}`, amount: totals.get(key) ?? 0 })
      cursor.setDate(cursor.getDate() + 1)
    }
    return days
  }, [allOrders, selectedSite?.id, range])

  const siteName = selectedSite?.name ?? 'Arogya Hospital'

  return (
    <Box sx={{ minHeight: '100%', bgcolor: C.background, p: { xs: 1.5, md: 3 } }}>
      {/* Header */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        gap={2}
        sx={{ ...navyBand, mb: 3 }}
      >
        <Box>
          <Typography fontSize={{ xs: 23, md: 27 }} fontWeight={800} color={C.navy}>
            Diagnostic Command Center
          </Typography>
          <Typography fontSize={13} color={C.muted} mt={0.5}>
            {siteName} · Financial Year: {financialYear ?? 'Not selected'}
          </Typography>
          <Typography fontSize={13} color={C.text} mt={1}>
            Monitor patients, lab orders, samples, test processing and report approvals.
          </Typography>
        </Box>

        <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1}>
          {RANGES.map((item) => {
            const value = rangeFor(item.key)
            const selected = value.from === range.from && value.to === range.to
            return (
              <Button key={item.key} variant={selected ? 'contained' : 'outlined'} aria-pressed={selected} onClick={() => setRange(value)} sx={{ textTransform: 'none', fontWeight: 700 }}>
                {item.label}
              </Button>
            )
          })}
          {(['from', 'to'] as const).map((field) => (
            <TextField
              key={field}
              type="date"
              size="small"
              label={field === 'from' ? 'From' : 'To'}
              InputLabelProps={{ shrink: true }}
              value={range[field]}
              onChange={(e) => e.target.value && setRange((current) => ({ ...current, [field]: e.target.value }))}
              sx={{ width: 165 }}
            />
          ))}
          <Button
            variant="outlined"
            startIcon={<RefreshRounded />}
            onClick={() => refetch()}
            disabled={isFetching}
            sx={{ borderRadius: 2, textTransform: 'none', borderColor: C.border, color: C.navy, bgcolor: '#fff' }}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={<PersonAddAlt1Rounded />}
            onClick={() => navigate('/diagnostic/patient-registration')}
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, bgcolor: C.primary }}
          >
            Register Patient
          </Button>
        </Stack>
      </Stack>

      {isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {readApiError(error, 'Unable to load diagnostic data.')}
        </Alert>
      )}

      {/* Main metrics */}
      <Grid container spacing={2} mb={3}>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <MetricCard title="Total Patients" value={summary.patients} subtitle="Unique UHIDs in lab orders" icon={GroupsRounded} color={C.primary} bg={C.blueBg} />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <MetricCard title="Total Orders" value={summary.orders} subtitle="Lab orders created" icon={AssignmentRounded} color="#0D9488" bg="#E8F8F5" />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <MetricCard title="Total Tests" value={summary.tests} subtitle="Tests ordered" icon={ScienceRounded} color={C.purple} bg={C.purpleBg} />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <MetricCard title="In Progress" value={summary.processing + summary.collected} subtitle="Collected / processing" icon={HourglassTopRounded} color={C.orange} bg={C.orangeBg} />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <MetricCard title="Completed" value={summary.completed} subtitle="Approved / released orders" icon={CheckCircleRounded} color={C.green} bg={C.greenBg} />
        </Grid>
      </Grid>

      {/* Workflow stage overview */}
      <Grid container spacing={2.5} mb={3}>
        <Grid item xs={12} lg={isAdmin ? 5 : 7}>
          <Paper elevation={0} sx={{ ...panelSx, p: 2.5, height: '100%' }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2.5}>
              <Box>
                <Typography fontSize={16} fontWeight={800} color={C.navy}>Patient Workflow Overview</Typography>
                <Typography fontSize={12} color={C.muted} mt={0.4}>Current order distribution by stage</Typography>
              </Box>
              <Chip label={`${summary.orders} orders`} size="small" sx={{ bgcolor: C.blueBg, color: C.primary, fontWeight: 700 }} />
            </Stack>

            {isLoading ? (
              <LinearProgress />
            ) : (
              <Stack gap={2.2}>
                {stageData.map((stage) => {
                  const percent = summary.orders
                    ? Math.min(100, (stage.value / summary.orders) * 100)
                    : 0

                  return (
                    <Box key={stage.label}>
                      <Stack direction="row" justifyContent="space-between" mb={0.7}>
                        <Typography fontSize={13} fontWeight={600} color={C.text}>{stage.label}</Typography>
                        <Typography fontSize={13} fontWeight={800} color={C.navy}>{stage.value}</Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={percent}
                        sx={{
                          height: 9,
                          borderRadius: 10,
                          bgcolor: '#EDF1F7',
                          '& .MuiLinearProgress-bar': {
                            bgcolor: stage.color,
                            borderRadius: 10,
                          },
                        }}
                      />
                    </Box>
                  )
                })}
              </Stack>
            )}

            <Typography fontSize={11} color={C.muted} mt={2}>
              Stage counts represent lab orders, not individual test-level statuses.
            </Typography>
          </Paper>
        </Grid>

        <Grid item xs={12} lg={isAdmin ? 4 : 5}>
          <Paper elevation={0} sx={{ ...panelSx, p: 2.5, height: '100%' }}>
            <Typography fontSize={16} fontWeight={800} color={C.navy}>Pending Work Summary</Typography>
            <Typography fontSize={12} color={C.muted} mt={0.4} mb={2}>Orders requiring attention</Typography>

            {[
              { label: 'Pending Sample Collection', value: summary.pendingCollection, color: C.orange, bg: C.orangeBg, path: '/diagnostic/sample-collection' },
              { label: 'Samples Collected', value: summary.collected, color: C.primary, bg: C.blueBg, path: '/diagnostic/receive-in-lab' },
              { label: 'Tests Processing', value: summary.processing, color: C.purple, bg: C.purpleBg, path: '/diagnostic/manual-results' },
              { label: 'Awaiting Approval', value: summary.awaitingApproval, color: C.green, bg: C.greenBg, path: '/diagnostic/dispatch' },
            ].map((item) => (
              <Stack
                key={item.label}
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                sx={{ py: 1.35, borderBottom: `1px solid ${C.border}`, cursor: 'pointer' }}
                onClick={() => navigate(item.path)}
              >
                <Stack direction="row" alignItems="center" gap={1.3}>
                  <Box sx={{ width: 34, height: 34, borderRadius: 2, bgcolor: item.bg, display: 'grid', placeItems: 'center' }}>
                    <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: item.color }} />
                  </Box>
                  <Typography fontSize={12.5} fontWeight={600} color={C.text}>{item.label}</Typography>
                </Stack>
                <Stack direction="row" alignItems="center" gap={1}>
                  <Typography fontWeight={800} color={C.navy}>{item.value}</Typography>
                  <ArrowForwardRounded sx={{ fontSize: 17, color: C.muted }} />
                </Stack>
              </Stack>
            ))}
          </Paper>
        </Grid>
        {isAdmin && (
          <Grid item xs={12} lg={3}>
            <Paper elevation={0} sx={{ ...panelSx, p: 2.5, height: '100%' }}>
              <Typography fontSize={16} fontWeight={800} color={C.navy}>{isToday ? "Today's Billing" : 'Billing'}</Typography>
              <Typography fontSize={12} color={C.muted} mt={0.4} mb={2}>{billing.count} orders</Typography>

              {isLoading ? (
                <LinearProgress />
              ) : (
                <>
                  <Typography fontSize={29} fontWeight={800} color={C.green}>{rupees(billing.net)}</Typography>
                  <Typography fontSize={12} color={C.muted} mb={1.5}>Net billed amount</Typography>
                  <Typography fontSize={11} fontWeight={700} color={C.text} mb={0.5}>
                    {range.from === range.to ? 'Last 7 days' : 'Day-wise billing'}
                  </Typography>
                  <Box sx={{ width: '100%', height: 130, mb: 1 }}>
                    <ResponsiveContainer>
                      <BarChart data={chart} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                        <XAxis dataKey="day" tick={{ fontSize: 10, fill: C.muted }} tickLine={false} axisLine={false} />
                        <Tooltip formatter={(value: number) => [rupees(value), 'Billed']} />
                        <Bar dataKey="amount" fill={C.primary} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                  {[
                    ['Gross Amount', billing.gross] as const,
                    ['Discount', billing.discount] as const,
                    ...billing.modes.map(([mode, value]) => [mode.split('_').join(' '), value] as const),
                  ].map(([label, value]) => (
                    <Stack key={label} direction="row" justifyContent="space-between" gap={1} py={1} sx={{ borderBottom: `1px solid ${C.border}` }}>
                      <Typography fontSize={12} fontWeight={600} color={C.text}>{label}</Typography>
                      <Typography fontSize={12.5} fontWeight={800} color={C.navy}>{rupees(value)}</Typography>
                    </Stack>
                  ))}
                </>
              )}
            </Paper>
          </Grid>
        )}
      </Grid>

      {/* Quick actions */}
      <Paper elevation={0} sx={{ ...panelSx, p: 2.5, mb: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
          <Box>
            <Typography fontSize={16} fontWeight={800} color={C.navy}>Diagnostic Workspace</Typography>
            <Typography fontSize={12} color={C.muted} mt={0.4}>Quick access to daily operations</Typography>
          </Box>
          <Chip label="Quick Actions" size="small" sx={{ bgcolor: C.blueBg, color: C.primary, fontWeight: 700 }} />
        </Stack>

        <Grid container spacing={1.5}>
          {workflow.map((item) => {
            const Icon = item.icon
            return (
              <Grid item xs={12} sm={6} md={4} lg={2} key={item.label}>
                <Paper
                  elevation={0}
                  onClick={() => navigate(item.path)}
                  sx={{
                    p: 1.7,
                    height: '100%',
                    border: `1px solid ${C.border}`,
                    borderRadius: 2.5,
                    cursor: 'pointer',
                    transition: '0.2s',
                    '&:hover': { borderColor: item.color, transform: 'translateY(-2px)', boxShadow: '0 7px 18px rgba(23,50,92,.07)' },
                  }}
                >
                  <Box sx={{ width: 38, height: 38, borderRadius: 2, bgcolor: `${item.color}14`, color: item.color, display: 'grid', placeItems: 'center', mb: 1.3 }}>
                    <Icon />
                  </Box>
                  <Typography fontSize={12.5} fontWeight={700} color={C.navy}>{item.label}</Typography>
                  <Typography fontSize={11} color={C.muted} mt={0.5}>Open workspace</Typography>
                </Paper>
              </Grid>
            )
          })}
        </Grid>
      </Paper>

      {/* Recent orders */}
      <Paper elevation={0} sx={{ ...panelSx, p: 2.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
          <Box>
            <Typography fontSize={16} fontWeight={800} color={C.navy}>Recent Lab Orders</Typography>
            <Typography fontSize={12} color={C.muted} mt={0.4}>Latest diagnostic activity</Typography>
          </Box>
          <Button
            endIcon={<ArrowForwardRounded />}
            onClick={() => navigate('/diagnostic/patients')}
            sx={{ textTransform: 'none', fontWeight: 700 }}
          >
            Patient Registry
          </Button>
        </Stack>

        {recentOrders.length === 0 && !isLoading ? (
          <Typography color={C.muted} fontSize={13} py={3} textAlign="center">No lab orders found.</Typography>
        ) : (
          <Box sx={{ overflowX: 'auto' }}>
            <Box sx={{ minWidth: 650 }}>
              {recentOrders.map((order) => {
                const status = getStatus(order.status)
                return (
                  <Stack key={order.id} direction="row" alignItems="center" justifyContent="space-between" gap={2} py={1.4} sx={{ borderBottom: `1px solid ${C.border}` }}>
                    <Stack direction="row" alignItems="center" gap={1.5} minWidth={180}>
                      <Avatar sx={{ width: 36, height: 36, bgcolor: C.blueBg, color: C.primary, fontSize: 14, fontWeight: 700 }}>
                        {(order.patientName || 'P').charAt(0).toUpperCase()}
                      </Avatar>
                      <Box>
                        <Typography fontSize={13} fontWeight={700} color={C.navy}>{order.patientName || 'Patient'}</Typography>
                        <Typography fontSize={11} color={C.muted}>{order.patientUhid || 'UHID unavailable'}</Typography>
                      </Box>
                    </Stack>
                    <Typography fontSize={12} color={C.text}>{order.orderNumber || order.id}</Typography>
                    <Typography fontSize={12} color={C.muted}>{order.tests?.length ?? 0} tests</Typography>
                    <Chip size="small" label={status.label} sx={{ bgcolor: status.bg, color: status.color, fontWeight: 700 }} />
                  </Stack>
                )
              })}
            </Box>
          </Box>
        )}
      </Paper>
    </Box>
  )
}