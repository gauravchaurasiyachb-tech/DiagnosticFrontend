import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardContent,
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
import { useMedicineAdvice, useSaveMedicineAdvice } from '../../../hooks/useConsultation';
import { durationUnitOptions } from '../../../constants/consultationOptions';
import type { MedicineAdviceRequest } from '../../../types/consultation.types';

const emptyLine: MedicineAdviceRequest = {
  medicineName: '',
  doseText: '',
  frequency: '',
  durationCount: 1,
  durationUnit: 'DAY',
  instructions: '',
  remark: '',
};

interface MedicineAdvicePanelProps {
  consultationId: number;
  locked: boolean;
}

export default function MedicineAdvicePanel({ consultationId, locked }: MedicineAdvicePanelProps) {
  const { showToast } = useToast();
  const { data: existing, isFetching } = useMedicineAdvice(consultationId);
  const saveMutation = useSaveMedicineAdvice();
  const [lines, setLines] = useState<MedicineAdviceRequest[]>([]);

  useEffect(() => {
    if (existing) {
      setLines(existing.map((item) => ({ ...item })));
    }
  }, [existing]);

  const updateLine = (index: number, field: keyof MedicineAdviceRequest, value: string | number) => {
    setLines((prev) => prev.map((line, i) => (i === index ? { ...line, [field]: value } : line)));
  };

  const addLine = () => setLines((prev) => [...prev, { ...emptyLine }]);
  const removeLine = (index: number) => setLines((prev) => prev.filter((_, i) => i !== index));

  const isValid = lines.every((line) => line.medicineName && line.doseText && line.frequency && line.durationCount > 0);

  const handleSave = async () => {
    if (!isValid) {
      showToast('Each medicine line needs a name, dose, frequency, and duration', 'error');
      return;
    }
    try {
      await saveMutation.mutateAsync({ consultationId, data: lines });
      showToast('Medicine advice saved', 'success');
    } catch {
      showToast('Unable to save medicine advice', 'error');
    }
  };

  return (
    <Card variant="outlined" sx={{ borderRadius: 2 }}>
      <CardContent>
        {locked && <Alert severity="info" sx={{ mb: 2 }}>Consultation is approved — revoke approval to edit medicines.</Alert>}
        {isFetching && <CircularProgress size={20} />}
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Medicine</TableCell>
              <TableCell>Dose</TableCell>
              <TableCell>Frequency</TableCell>
              <TableCell width={90}>Duration</TableCell>
              <TableCell width={140}>Unit</TableCell>
              <TableCell>Instructions</TableCell>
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
                    value={line.medicineName}
                    onChange={(e) => updateLine(index, 'medicineName', e.target.value)}
                    disabled={locked}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    fullWidth
                    size="small"
                    value={line.doseText}
                    onChange={(e) => updateLine(index, 'doseText', e.target.value)}
                    disabled={locked}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    fullWidth
                    size="small"
                    value={line.frequency}
                    onChange={(e) => updateLine(index, 'frequency', e.target.value)}
                    disabled={locked}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    value={line.durationCount}
                    onChange={(e) => updateLine(index, 'durationCount', Number(e.target.value))}
                    disabled={locked}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    fullWidth
                    size="small"
                    select
                    value={line.durationUnit}
                    onChange={(e) => updateLine(index, 'durationUnit', e.target.value)}
                    disabled={locked}
                  >
                    {durationUnitOptions.map((option) => (
                      <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
                    ))}
                  </TextField>
                </TableCell>
                <TableCell>
                  <TextField
                    fullWidth
                    size="small"
                    value={line.instructions}
                    onChange={(e) => updateLine(index, 'instructions', e.target.value)}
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
            No medicines added yet
          </Typography>
        )}
        <Stack direction="row" justifyContent="space-between" sx={{ mt: 2 }}>
          <Button startIcon={<AddRoundedIcon />} onClick={addLine} disabled={locked}>
            Add Medicine
          </Button>
          <Button variant="contained" disabled={locked || saveMutation.isPending} onClick={handleSave}>
            {saveMutation.isPending ? <CircularProgress size={20} /> : 'Save Medicine Advice'}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
