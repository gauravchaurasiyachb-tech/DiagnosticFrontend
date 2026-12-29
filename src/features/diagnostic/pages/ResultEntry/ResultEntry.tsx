import { useState } from 'react';
import { useForm, useFieldArray, type Control } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  TextField,
  Typography,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  CircularProgress,
  Checkbox,
  FormControlLabel,
  IconButton,
  Divider,
} from '@mui/material';
import type { ChipProps } from '@mui/material/Chip';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../../../shared/hooks/useToast';
import { labOrderService } from '../../services/labOrderService';
import type { LabOrder } from '../../types/lab.types';
import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';
import ScienceIcon from '@mui/icons-material/Science';
import WarningIcon from '@mui/icons-material/Warning';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';

const resultSchema = z.object({
  tests: z.array(z.object({
    testId: z.number(),
    testName: z.string(),
    interpretation: z.string().optional(),
    technician: z.string().min(1, 'Technician is required'),
    results: z.array(z.object({
      parameterName: z.string().min(1, 'Parameter name is required'),
      value: z.string().min(1, 'Value is required'),
      unit: z.string().optional(),
      referenceRange: z.string().optional(),
      isCritical: z.boolean().default(false),
      remarks: z.string().optional(),
    })).min(1, 'Add at least one parameter'),
  })),
});

type ResultFormData = z.infer<typeof resultSchema>;

const checkAbnormal = (value: string, referenceRange?: string) => {
  if (!value || !referenceRange) {
    return false;
  }

  const numValue = Number.parseFloat(value);
  const rangeMatch = referenceRange.match(/([\d.]+)\s*[-–]\s*([\d.]+)/);
  if (rangeMatch && !Number.isNaN(numValue)) {
    const low = Number.parseFloat(rangeMatch[1]);
    const high = Number.parseFloat(rangeMatch[2]);
    return numValue < low || numValue > high;
  }

  return false;
};

function TestResultCard({ control, testIndex, register, watch }: {
  control: Control<ResultFormData>;
  testIndex: number;
  register: ReturnType<typeof useForm<ResultFormData>>['register'];
  watch: ReturnType<typeof useForm<ResultFormData>>['watch'];
}) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: `tests.${testIndex}.results`,
  });

  const testName = watch(`tests.${testIndex}.testName`);

  return (
    <Card sx={{ mb: 3 }}>
      <CardContent>
        <Typography variant="h6" gutterBottom>{testName}</Typography>

        {fields.map((field, paramIndex) => {
          const value = watch(`tests.${testIndex}.results.${paramIndex}.value`);
          const referenceRange = watch(`tests.${testIndex}.results.${paramIndex}.referenceRange`);
          const isAbnormal = checkAbnormal(value, referenceRange);

          return (
            <Box key={field.id} sx={{ mb: 2 }}>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} md={3}>
                  <TextField
                    fullWidth
                    label="Parameter"
                    {...register(`tests.${testIndex}.results.${paramIndex}.parameterName` as const)}
                  />
                </Grid>
                <Grid item xs={6} md={2}>
                  <TextField
                    fullWidth
                    label="Value"
                    {...register(`tests.${testIndex}.results.${paramIndex}.value` as const)}
                    InputProps={{
                      endAdornment: isAbnormal ? <WarningIcon color="error" fontSize="small" /> : null,
                    }}
                  />
                </Grid>
                <Grid item xs={6} md={2}>
                  <TextField
                    fullWidth
                    label="Unit"
                    {...register(`tests.${testIndex}.results.${paramIndex}.unit` as const)}
                  />
                </Grid>
                <Grid item xs={6} md={2}>
                  <TextField
                    fullWidth
                    label="Reference Range"
                    placeholder="e.g. 13.0-17.0"
                    {...register(`tests.${testIndex}.results.${paramIndex}.referenceRange` as const)}
                  />
                </Grid>
                <Grid item xs={4} md={2}>
                  <FormControlLabel
                    control={<Checkbox {...register(`tests.${testIndex}.results.${paramIndex}.isCritical` as const)} />}
                    label="Critical"
                  />
                </Grid>
                <Grid item xs={2} md={1}>
                  <IconButton size="small" color="error" onClick={() => remove(paramIndex)} disabled={fields.length === 1}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Remarks"
                    {...register(`tests.${testIndex}.results.${paramIndex}.remarks` as const)}
                  />
                </Grid>
              </Grid>
              {paramIndex < fields.length - 1 && <Divider sx={{ mt: 2 }} />}
            </Box>
          );
        })}

        <Button
          size="small"
          startIcon={<AddIcon />}
          onClick={() => append({ parameterName: '', value: '', unit: '', referenceRange: '', isCritical: false, remarks: '' })}
          sx={{ mb: 2 }}
        >
          Add Parameter
        </Button>

        <Grid container spacing={2}>
          <Grid item xs={12}>
            <TextField
              fullWidth
              multiline
              rows={2}
              label="Interpretation"
              {...register(`tests.${testIndex}.interpretation` as const)}
              placeholder="Clinical interpretation of results..."
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Technician"
              {...register(`tests.${testIndex}.technician` as const)}
            />
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  );
}

export default function ResultEntry() {
  const [selectedOrder, setSelectedOrder] = useState<LabOrder | null>(null);
  const [openDialog, setOpenDialog] = useState(false);
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { register, handleSubmit, control, watch, reset } = useForm<ResultFormData>({
    resolver: zodResolver(resultSchema),
    defaultValues: { tests: [] },
  });

  const { fields } = useFieldArray({
    control,
    name: 'tests',
  });

  const { data: orders = [], isLoading } = useQuery<LabOrder[]>({
    queryKey: ['labOrders', 'pending', 'results'],
    queryFn: () => labOrderService.pendingResults(),
    staleTime: 60 * 1000,
  });

  const resultMutation = useMutation({
    mutationFn: async (data: ResultFormData) => {
      if (!selectedOrder) {
        throw new Error('No order selected');
      }
      await Promise.all(
        data.tests.map((test) =>
          labOrderService.saveResults(selectedOrder.id, test.testId, {
            interpretation: test.interpretation,
            technician: test.technician,
            results: test.results.map((result) => ({
              parameterName: result.parameterName,
              value: result.value,
              unit: result.unit,
              referenceRange: result.referenceRange,
              isCritical: result.isCritical,
              remarks: result.remarks,
            })),
          })
        )
      );
    },
    onSuccess: () => {
      showToast('Results saved successfully!', 'success');
      queryClient.invalidateQueries({ queryKey: ['labOrders'] });
      setOpenDialog(false);
      setSelectedOrder(null);
      reset({ tests: [] });
    },
  });

  const handleEnterResults = (order: LabOrder) => {
    setSelectedOrder(order);
    const pendingTests = order.tests.filter((test) => test.status === 'COLLECTED' || test.status === 'PROCESSING');
    reset({
      tests: pendingTests.map((test) => ({
        testId: test.id,
        testName: test.testName,
        interpretation: '',
        technician: '',
        results: [{ parameterName: '', value: '', unit: '', referenceRange: '', isCritical: false, remarks: '' }],
      })),
    });
    setOpenDialog(true);
  };

  const onSubmit = (data: ResultFormData) => {
    resultMutation.mutate(data);
  };

  const getStatusChip = (status: LabOrder['status']) => {
    const colors: Record<LabOrder['status'], { color: ChipProps['color']; label: string }> = {
      REGISTERED: { color: 'default', label: 'Registered' },
      COLLECTED: { color: 'info', label: 'Collected' },
      PROCESSING: { color: 'warning', label: 'Processing' },
      VALIDATED: { color: 'success', label: 'Validated' },
      APPROVED: { color: 'success', label: 'Approved' },
      RELEASED: { color: 'success', label: 'Handed over' },
      CANCELLED: { color: 'error', label: 'Cancelled' },
    };

    const config = colors[status];
    return <Chip label={config.label} color={config.color} size="small" />;
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <ScienceIcon sx={{ color: '#2f80ff' }} /> Result Entry
      </Typography>

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6">Pending Results</Typography>
              <Typography variant="h3" color="primary">{orders.length}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={8}>
          <Alert severity="info">
            Enter test results for collected samples. Abnormal values are flagged automatically by the server.
          </Alert>
        </Grid>
      </Grid>

      <Card>
        <CardContent>
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Order #</TableCell>
                  <TableCell>Patient</TableCell>
                  <TableCell>Tests</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoading && (
                  <TableRow>
                    <TableCell colSpan={5} align="center"><CircularProgress size={24} /></TableCell>
                  </TableRow>
                )}
                {!isLoading && orders.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} align="center">
                      <Typography color="text.secondary">No results pending entry</Typography>
                    </TableCell>
                  </TableRow>
                )}
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>{order.orderNumber}</TableCell>
                    <TableCell>{order.patientName}</TableCell>
                    <TableCell>{order.tests.map((test) => test.testName).join(', ')}</TableCell>
                    <TableCell>{getStatusChip(order.status)}</TableCell>
                    <TableCell>
                      <Button
                        variant="contained"
                        size="small"
                        startIcon={<EditIcon />}
                        onClick={() => handleEnterResults(order)}
                      >
                        Enter Results
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="lg" fullWidth>
        <DialogTitle>
          <Stack direction="row" alignItems="center" spacing={1}>
            <EditIcon color="primary" /> Enter Results - {selectedOrder?.orderNumber}
          </Stack>
        </DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mb: 2 }}>
            Values outside reference range will be marked as abnormal.
          </Alert>

          <form id="result-form" onSubmit={handleSubmit(onSubmit)}>
            {fields.length === 0 && (
              <Alert severity="info">All tests on this order already have results submitted.</Alert>
            )}
            {fields.map((field, index) => (
              <TestResultCard key={field.id} control={control} testIndex={index} register={register} watch={watch} />
            ))}
          </form>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
          <Button
            type="submit"
            form="result-form"
            variant="contained"
            startIcon={<SaveIcon />}
            disabled={resultMutation.isPending || fields.length === 0}
          >
            {resultMutation.isPending ? <CircularProgress size={24} /> : 'Save Results'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
