import {
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import ToggleOnIcon from '@mui/icons-material/ToggleOn';
import ToggleOffIcon from '@mui/icons-material/ToggleOff';
import type { MasterValue } from '../../services/diagnosticTestService';
import type { MasterFieldConfig } from './MasterFormDialog';

export type MasterColumn = {
  field: keyof MasterValue;
  label: string;
};

type Props = {
  rows: MasterValue[];
  columns: MasterColumn[];
  fields: MasterFieldConfig[];
  loading: boolean;
  savingStatus: boolean;
  onEdit: (row: MasterValue) => void;
  onToggleStatus: (row: MasterValue) => void;
};

export default function MasterGrid({
  rows,
  columns,
  fields,
  loading,
  savingStatus,
  onEdit,
  onToggleStatus,
}: Props) {
  const visibleColumns = columns.filter((column) =>
    column.field === 'isActive'
    || column.field === 'code'
    || column.field === 'parentName'
    || fields.some((field) => field.name === column.field),
  );

  return (
    <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
      <Table size="small">
        <TableHead sx={{ bgcolor: '#f7f9fc' }}>
          <TableRow>
            {visibleColumns.map((column) => (
              <TableCell key={column.field}><b>{column.label}</b></TableCell>
            ))}
            <TableCell align="right"><b>Actions</b></TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell colSpan={visibleColumns.length + 1} align="center" sx={{ py: 4 }}>
                <CircularProgress size={24} />
              </TableCell>
            </TableRow>
          ) : rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={visibleColumns.length + 1} align="center" sx={{ py: 4 }}>
                <Typography color="text.secondary">No records found. Click Add to create one.</Typography>
              </TableCell>
            </TableRow>
          ) : rows.map((row) => (
            <TableRow key={row.id} hover>
              {visibleColumns.map((column) => (
                <TableCell key={column.field}>
                  {column.field === 'isActive' ? (
                    <Chip
                      size="small"
                      label={row.isActive ? 'Active' : 'Inactive'}
                      color={row.isActive ? 'success' : 'default'}
                    />
                  ) : typeof row[column.field] === 'boolean' ? (
                    row[column.field] ? 'Yes' : 'No'
                  ) : (
                    row[column.field] === undefined || row[column.field] === null || row[column.field] === ''
                      ? '—'
                      : String(row[column.field])
                  )}
                </TableCell>
              ))}
              <TableCell align="right">
                <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                  <Button size="small" variant="outlined" startIcon={<EditIcon />} onClick={() => onEdit(row)}>
                    Edit
                  </Button>
                  <Button
                    size="small"
                    color={row.isActive ? 'warning' : 'success'}
                    startIcon={row.isActive ? <ToggleOffIcon /> : <ToggleOnIcon />}
                    disabled={savingStatus}
                    onClick={() => onToggleStatus(row)}
                  >
                    {row.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                </Stack>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
