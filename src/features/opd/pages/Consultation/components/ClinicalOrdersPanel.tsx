import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  IconButton,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded';
import { useToast } from '../../../../../shared/hooks/useToast';
import { useClinicalOrders, useSaveClinicalOrders } from '../../../hooks/useConsultation';
import { orderTypeOptions } from '../../../constants/consultationOptions';
import type { ClinicalOrderRequest } from '../../../types/consultation.types';

const emptyLine: ClinicalOrderRequest = { orderType: 'INVESTIGATION', description: '', remark: '' };

interface ClinicalOrdersPanelProps {
  consultationId: number;
  locked: boolean;
}

export default function ClinicalOrdersPanel({ consultationId, locked }: ClinicalOrdersPanelProps) {
  const { showToast } = useToast();
  const { data: existing, isFetching } = useClinicalOrders(consultationId);
  const saveMutation = useSaveClinicalOrders();
  const [lines, setLines] = useState<ClinicalOrderRequest[]>([]);

  useEffect(() => {
    if (existing) {
      setLines(existing.map((item) => ({ orderType: item.orderType, description: item.description, remark: item.remark })));
    }
  }, [existing]);

  const updateLine = (index: number, field: keyof ClinicalOrderRequest, value: string) => {
    setLines((prev) => prev.map((line, i) => (i === index ? { ...line, [field]: value } : line)));
  };

  const addLine = () => setLines((prev) => [...prev, { ...emptyLine }]);
  const removeLine = (index: number) => setLines((prev) => prev.filter((_, i) => i !== index));

  const isValid = lines.every((line) => line.description);

  const handleSave = async () => {
    if (!isValid) {
      showToast('Every order needs a description', 'error');
      return;
    }
    try {
      await saveMutation.mutateAsync({ consultationId, data: lines });
      showToast('Orders saved', 'success');
    } catch {
      showToast('Unable to save orders', 'error');
    }
  };

  return (
    <Card variant="outlined" sx={{ borderRadius: 2 }}>
      <CardContent>
        {locked && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Consultation is approved — revoke approval to edit orders.
          </Alert>
        )}
        {isFetching && <CircularProgress size={20} />}
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell width={220}>Type</TableCell>
              <TableCell>Description</TableCell>
              <TableCell>Remark</TableCell>
              <TableCell width={40} />
            </TableRow>
          </TableHead>
          <TableBody>
            {lines.map((line, index) => (
              <TableRow key={index}>
                <TableCell>
                  <TextField
                    fullWidth
                    size="small"
                    select
                    value={line.orderType}
                    onChange={(e) => updateLine(index, 'orderType', e.target.value)}
                    disabled={locked}
                  >
                    {orderTypeOptions.map((option) => (
                      <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                    ))}
                  </TextField>
                </TableCell>
                <TableCell>
                  <TextField
                    fullWidth
                    size="small"
                    value={line.description}
                    onChange={(e) => updateLine(index, 'description', e.target.value)}
                    disabled={locked}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    fullWidth
                    size="small"
                    value={line.remark}
                    onChange={(e) => updateLine(index, 'remark', e.target.value)}
                    disabled={locked}
                  />
                </TableCell>
                <TableCell>
                  <IconButton size="small" onClick={() => removeLine(index)} disabled={locked}>
                    <DeleteRoundedIcon fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {lines.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
            No investigations or services ordered yet
          </Typography>
        )}
        {existing && existing.length > 0 && (
          <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
            {existing.map((order) => (
              <Chip
                key={order.id}
                size="small"
                label={`${order.orderType === 'INVESTIGATION' ? 'Investigation' : 'Service'}: ${order.description}`}
                variant="outlined"
              />
            ))}
          </Stack>
        )}
        <Stack direction="row" justifyContent="space-between" sx={{ mt: 2 }}>
          <Button startIcon={<AddRoundedIcon />} onClick={addLine} disabled={locked}>
            Add Order
          </Button>
          <Button variant="contained" disabled={locked || saveMutation.isPending} onClick={handleSave}>
            {saveMutation.isPending ? <CircularProgress size={20} /> : 'Save Orders'}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
