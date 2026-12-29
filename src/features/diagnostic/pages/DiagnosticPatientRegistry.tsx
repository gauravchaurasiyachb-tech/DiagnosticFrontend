import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Avatar, Box, Button, Card, Chip, Dialog, DialogContent, IconButton, Stack, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import PersonAddAlt1RoundedIcon from '@mui/icons-material/PersonAddAlt1Rounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import AssignmentRoundedIcon from '@mui/icons-material/AssignmentRounded';
import ScienceRoundedIcon from '@mui/icons-material/ScienceRounded';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { labOrderService } from '../services/labOrderService';
import type { LabOrder } from '../types/lab.types';
import { readApiError } from '../../../shared/services/apiError';
import { diagnosticJourneyService } from '../services/diagnosticJourneyService';
import { actionSx, btn, Grid, Page } from '../components/labUi';

const colors = {
  navy: '#17325C',
  navyLight: '#17325C',
  blue: '#2F80FF',
  cyan: '#06B6D4',
  border: '#E6EDF6',
  muted: '#788BA5',
  background: '#F5F8FD',
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'APPROVED':
    case 'RELEASED': return 'success';
    case 'CANCELLED': return 'error';
    case 'COLLECTED':
    case 'PROCESSING': return 'info';
    case 'REGISTERED': return 'warning';
    default: return 'default';
  }
};

const formatDate = (value?: string) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
};

export default function DiagnosticPatientRegistry() {
  const navigate = useNavigate();
  const [open, setOpen] = useState<(typeof patients)[number] | null>(null);

  const {
    data: orders = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery<LabOrder[]>({
    queryKey: ['labOrders'],
    queryFn: () => labOrderService.getAll(),
  });

  // Same data as the Lists page: stage, place, hours, critical and sent-outside.
  const views = useQuery({ queryKey: ['diagnosticViews'], queryFn: () => diagnosticJourneyService.views(), enabled: !!open });

  const patients = useMemo(() => {
    const map = new Map<string, {
      uhid: string;
      name: string;
      orders: LabOrder[];
      tests: number;
      lastOrder: string;
    }>();

    orders.forEach((order) => {
      const uhid = order.patientUhid;
      if (!uhid) return;

      if (!map.has(uhid)) {
        map.set(uhid, {
          uhid,
          name: order.patientName || 'Name unavailable',
          orders: [],
          tests: 0,
          lastOrder: order.createdAt,
        });
      }

      const patient = map.get(uhid)!;
      patient.orders.push(order);
      patient.tests += order.tests?.length || 0;

      if (order.patientName && patient.name === 'Name unavailable') {
        patient.name = order.patientName;
      }

      if (
        new Date(order.createdAt).getTime() >
        new Date(patient.lastOrder).getTime()
      ) {
        patient.lastOrder = order.createdAt;
      }
    });

    return Array.from(map.values()).sort(
      (a, b) => new Date(b.lastOrder).getTime() -
                new Date(a.lastOrder).getTime()
    );
  }, [orders]);

  const totalTests = orders.reduce(
    (sum, order) => sum + (order.tests?.length || 0), 0
  );

  const metricCard = (
    title: string,
    value: number,
    subtitle: string,
    icon: ReactNode,
    accent: string
  ) => (
    <Card sx={{
      flex: 1, minWidth: 0, borderRadius: 3,
      border: `1px solid ${colors.border}`,
      boxShadow: '0 5px 20px rgba(23, 50, 92, 0.045)',
    }}>
      <Box sx={{ p: 2.2 }}>
        <Stack direction="row" justifyContent="space-between">
          <Box>
            <Typography color="text.secondary" fontSize={12} fontWeight={600}>
              {title}
            </Typography>
            <Typography variant="h4" fontWeight={800} sx={{ mt: 1 }}>
              {value.toLocaleString()}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {subtitle}
            </Typography>
          </Box>
          <Avatar sx={{
            bgcolor: `${accent}16`,
            color: accent,
            width: 46, height: 46,
            borderRadius: 2.5,
          }}>
            {icon}
          </Avatar>
        </Stack>
      </Box>
    </Card>
  );

  return (
    <Page title="Patient Registry" subtitle="Patient intelligence, order history and diagnostic activity" badge={`${patients.length} patients`}
      error={isError ? readApiError(error, 'Unable to load patient registry') : ''} done="" onDone={() => {}}
      actions={<>
        <Button variant="outlined" sx={btn} startIcon={<RefreshRoundedIcon />} disabled={isFetching} onClick={() => refetch()}>Refresh</Button>
        <Button variant="contained" sx={btn} startIcon={<PersonAddAlt1RoundedIcon />} onClick={() => navigate('/diagnostic/patient-registration')}>New Patient</Button>
      </>}>
      {/* Overview Metrics */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        {metricCard(
          'TOTAL PATIENTS', patients.length, 'Unique UHIDs',
          <GroupsRoundedIcon />, '#2563EB'
        )}
        {metricCard(
          'LAB ORDERS', orders.length, 'Total registered orders',
          <AssignmentRoundedIcon />, '#7C3AED'
        )}
        {metricCard(
          'TOTAL TESTS', totalTests, 'Tests across all orders',
          <ScienceRoundedIcon />, '#0891B2'
        )}
      </Stack>

      <Grid rows={patients.map((patient, index) => ({ ...patient, id: index }))} loading={isLoading} sizes={[10, 25, 50]}
        searchLabel="Search name, UHID or order..."
        heads={['Patient', 'UHID', 'Orders', 'Tests', 'Last Activity', 'Action']}
        words={(patient) => [patient.name, patient.uhid, ...patient.orders.map((order) => order.orderNumber)]}
        onRow={setOpen}
        cells={(patient) => [
          <b>{patient.name}</b>,
          patient.uhid,
          patient.orders.length,
          patient.tests,
          formatDate(patient.lastOrder),
          <Button size="small" sx={actionSx} onClick={() => setOpen(patient)}>Details</Button>,
        ]} />

      {open && (() => {
        const mine = new Set(open.orders.map((order) => order.orderNumber));
        const own = <T extends { orderNumber: string }>(list?: T[]) => (list ?? []).filter((row) => mine.has(row.orderNumber));
        const pending = own(views.data?.pending);
        const critical = own(views.data?.critical);
        const outside = own(views.data?.outsource);
        const tat = own(views.data?.tat);
        const late = Math.max(0, ...tat.filter((row) => !row.approved).map((row) => row.hours));
        const tiles: [string, string | number, string][] = [
          ['Orders', open.orders.length, colors.navy], ['Pending tests', pending.length, '#B26A00'],
          ['Open since', late ? `${late} h` : '-', '#7C3AED'], ['Critical', critical.length, '#D92D20'],
        ];
        return (
          <Dialog open onClose={() => setOpen(null)} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: '10px', overflow: 'hidden' } }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 3, py: 2, bgcolor: colors.navy, color: '#fff' }}>
              <Box>
                <Typography fontSize={20} fontWeight={800}>{open.name}</Typography>
                <Typography fontSize={12}>{open.uhid} · {open.tests} tests · Last activity {formatDate(open.lastOrder)}</Typography>
              </Box>
              <IconButton aria-label="Close" onClick={() => setOpen(null)} sx={{ color: '#fff' }}><CloseIcon /></IconButton>
            </Stack>
            <DialogContent sx={{ bgcolor: colors.background, px: 3, pt: '20px !important', pb: 3 }}>
              {views.isError && <Typography color="error" variant="body2" mb={1.5}>{readApiError(views.error, 'Could not load the sample status')}</Typography>}
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' }, gap: 1.5, mb: 2 }}>
                {tiles.map(([label, value, color]) => (
                  <Box key={label} sx={{ p: 1.5, bgcolor: '#fff', border: `1px solid ${colors.border}`, borderRadius: '8px' }}>
                    <Typography fontSize={12} color={colors.muted}>{label}</Typography>
                    <Typography fontSize={22} fontWeight={800} color={color}>{views.isLoading ? '…' : value}</Typography>
                  </Box>
                ))}
              </Box>
              {([['Critical values', critical], ['Sent outside', outside]] as const).map(([title, list]) => !!list.length && (
                <Box key={title} sx={{ mb: 2, p: 1.5, bgcolor: '#FFF4F2', borderRadius: '8px' }}>
                  <Typography fontWeight={800} fontSize={13}>{title}</Typography>
                  {list.map((row, index) => <Typography key={index} fontSize={13}>{row.testName} · {row.detail} {row.place || ''}</Typography>)}
                </Box>
              ))}
              <Stack spacing={1.5}>
                {open.orders.map((order) => {
                  const hours = tat.find((row) => row.orderNumber === order.orderNumber);
                  return (
                    <Box key={order.id} sx={{ bgcolor: '#fff', border: `1px solid ${colors.border}`, borderRadius: '8px' }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ px: 2, py: 1.25, borderBottom: `1px solid ${colors.border}` }}>
                        <Box>
                          <Typography fontWeight={800} fontSize={14}>{order.orderNumber}</Typography>
                          <Typography fontSize={12} color={colors.muted}>{formatDate(order.createdAt)}</Typography>
                        </Box>
                        <Stack direction="row" spacing={1}>
                          {hours && <Chip size="small" variant="outlined" label={`${hours.hours} h · ${hours.approved ? 'approved' : 'still open'}`} />}
                          <Chip size="small" label={order.status} color={getStatusColor(order.status)} />
                        </Stack>
                      </Stack>
                      {order.tests?.map((test) => {
                        const row = pending.find((item) => item.orderNumber === order.orderNumber && item.testName === test.testName);
                        return (
                          <Box key={test.id} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr 2fr' }, gap: 1, px: 2, py: 1, fontSize: 13 }}>
                            <b>{test.testName}</b>
                            <span>{row?.detail || test.status}</span>
                            <Box component="span" sx={{ color: colors.muted }}>{row?.place || '-'}</Box>
                          </Box>
                        );
                      })}
                    </Box>
                  );
                })}
              </Stack>
            </DialogContent>
          </Dialog>
        );
      })()}
    </Page>
  );
}