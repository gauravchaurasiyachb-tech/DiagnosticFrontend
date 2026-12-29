import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Grid,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from 'recharts';
import { useRecordVitals, useVitalsTimeline } from '../../../hooks/useConsultation';
import type { VitalsEntryRequest } from '../../../types/consultation.types';

const emptyForm: VitalsEntryRequest = {};

interface VitalsPanelProps {
  consultationId: number;
  locked: boolean;
}

export default function VitalsPanel({ consultationId, locked }: VitalsPanelProps) {
  const [form, setForm] = useState<VitalsEntryRequest>(emptyForm);
  const { data: timeline, isFetching } = useVitalsTimeline(consultationId);
  const recordMutation = useRecordVitals();

  const setField = (field: keyof VitalsEntryRequest) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setForm((prev) => ({
      ...prev,
      [field]: field === 'findings' ? value : value === '' ? undefined : Number(value),
    }));
  };

  const hasAnyValue = Object.values(form).some((value) => value !== undefined && value !== '');

  const handleRecord = async () => {
    if (!hasAnyValue) return;
    await recordMutation.mutateAsync({ consultationId, data: form });
    setForm(emptyForm);
  };

  const chartData = (timeline ?? [])
    .slice()
    .reverse()
    .map((entry) => ({
      time: new Date(entry.recordedAt).toLocaleDateString(undefined, { day: '2-digit', month: 'short' }),
      Temperature: entry.temperature ?? null,
      Pulse: entry.pulse ?? null,
      SpO2: entry.spo2 ?? null,
    }));

  return (
    <Box>
      <Card variant="outlined" sx={{ borderRadius: 2, mb: 3 }}>
        <CardContent>
          <Typography variant="subtitle1" fontWeight={700} gutterBottom>
            Record Vitals
          </Typography>
          {locked && <Alert severity="info" sx={{ mb: 2 }}>Consultation is approved. Vitals can still be recorded for follow-up tracking.</Alert>}
          <Grid container spacing={2}>
            <Grid item xs={6} sm={3}>
              <TextField fullWidth type="number" label="Temperature (°F)" value={form.temperature ?? ''} onChange={setField('temperature')} />
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField fullWidth type="number" label="BP Systolic" value={form.bpSystolic ?? ''} onChange={setField('bpSystolic')} />
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField fullWidth type="number" label="BP Diastolic" value={form.bpDiastolic ?? ''} onChange={setField('bpDiastolic')} />
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField fullWidth type="number" label="Pulse (bpm)" value={form.pulse ?? ''} onChange={setField('pulse')} />
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField fullWidth type="number" label="Weight (kg)" value={form.weight ?? ''} onChange={setField('weight')} />
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField fullWidth type="number" label="Height (cm)" value={form.height ?? ''} onChange={setField('height')} />
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField fullWidth type="number" label="SpO2 (%)" value={form.spo2 ?? ''} onChange={setField('spo2')} />
            </Grid>
            <Grid item xs={6} sm={3}>
              <TextField fullWidth type="number" label="Respiration Rate" value={form.respirationRate ?? ''} onChange={setField('respirationRate')} />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Findings (abdomen/CNS/CVS)" value={form.findings ?? ''} onChange={setField('findings')} />
            </Grid>
          </Grid>
          <Stack direction="row" justifyContent="flex-end" sx={{ mt: 2 }}>
            <Button variant="contained" disabled={!hasAnyValue || recordMutation.isPending} onClick={handleRecord}>
              {recordMutation.isPending ? <CircularProgress size={20} /> : 'Save Vitals Entry'}
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {chartData.length > 1 && (
        <Card variant="outlined" sx={{ borderRadius: 2, mb: 3 }}>
          <CardContent>
            <Typography variant="subtitle1" fontWeight={700} gutterBottom>
              Vitals Trend
            </Typography>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <ChartTooltip />
                <Line type="monotone" dataKey="Temperature" stroke="#ef4444" connectNulls />
                <Line type="monotone" dataKey="Pulse" stroke="#3b82f6" connectNulls />
                <Line type="monotone" dataKey="SpO2" stroke="#22c55e" connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <Typography variant="subtitle1" fontWeight={700} gutterBottom>
        Vitals Timeline
      </Typography>
      {isFetching && <CircularProgress size={20} />}
      <TableContainer component={Card} variant="outlined" sx={{ borderRadius: 2 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Recorded At</TableCell>
              <TableCell>Temp</TableCell>
              <TableCell>BP</TableCell>
              <TableCell>Pulse</TableCell>
              <TableCell>SpO2</TableCell>
              <TableCell>Weight/Height/BMI</TableCell>
              <TableCell>Findings</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {timeline?.map((entry) => (
              <TableRow key={entry.id} hover>
                <TableCell>{new Date(entry.recordedAt).toLocaleString()}</TableCell>
                <TableCell>{entry.temperature ?? '—'}</TableCell>
                <TableCell>{entry.bpSystolic && entry.bpDiastolic ? `${entry.bpSystolic}/${entry.bpDiastolic}` : '—'}</TableCell>
                <TableCell>{entry.pulse ?? '—'}</TableCell>
                <TableCell>{entry.spo2 ?? '—'}</TableCell>
                <TableCell>{[entry.weight, entry.height, entry.bmi].filter(Boolean).join(' / ') || '—'}</TableCell>
                <TableCell>{entry.findings ?? '—'}</TableCell>
              </TableRow>
            ))}
            {timeline?.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} align="center">
                  <Typography variant="body2" color="text.secondary">No vitals recorded yet</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
