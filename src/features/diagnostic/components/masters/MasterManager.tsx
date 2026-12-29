import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../../../shared/hooks/useToast';
import { readApiError } from '../../../../shared/services/apiError';
import { diagnosticTestService } from '../../services/diagnosticTestService';
import type { MasterValue, MasterValueRequest } from '../../services/diagnosticTestService';
import { MASTER_LABELS, MasterType } from '../../types/lab.types';
import MasterGrid, { type MasterColumn } from './MasterGrid';
import MasterFormDialog, { type MasterFieldConfig, type MasterFormValues } from './MasterFormDialog';

type MasterConfig = {
  fields: MasterFieldConfig[];
  columns: MasterColumn[];
};

// Unit Master has its own fields. Other masters temporarily use the common fields
// until their individual requirements are finalized.
const DEFAULT_CONFIG: MasterConfig = {
  fields: [
    { name: 'name', label: 'Name', required: true, placeholder: 'Enter name' },
    { name: 'description', label: 'Description', multiline: true, placeholder: 'Enter description' },
  ],
  columns: [
    { field: 'name', label: 'Name' },
    { field: 'description', label: 'Description' },
    { field: 'isActive', label: 'Status' },
  ],
};

const MASTER_CONFIG: Partial<Record<MasterType, MasterConfig>> = {
  [MasterType.UNIT]: {
    fields: [
      { name: 'name', label: 'Unit Name', required: true, placeholder: 'e.g. Kilogram' },
      { name: 'shortName', label: 'Unit Symbol', required: true, placeholder: 'e.g. kg' },
    ],
    columns: [
      { field: 'code', label: 'Code' },
      { field: 'name', label: 'Unit Name' },
      { field: 'shortName', label: 'Unit Symbol' },
      { field: 'isActive', label: 'Status' },
    ],
  },
  [MasterType.SAMPLE_TYPE]: {
    fields: [
      { name: 'name', label: 'Sample Name', required: true, placeholder: 'e.g. Serum' },
      { name: 'shortName', label: 'Short Name', placeholder: 'e.g. SER' },
      { name: 'numericCode', label: 'Numeric Code', placeholder: 'e.g. 01' },
      { name: 'description', label: 'Description', multiline: true },
    ],
    columns: [
      { field: 'code', label: 'Code' },
      { field: 'name', label: 'Sample' },
      { field: 'numericCode', label: 'Numeric Code' },
      { field: 'description', label: 'Description' },
      { field: 'isActive', label: 'Status' },
    ],
  },
  [MasterType.TEST_CATEGORY]: {
    fields: [
      { name: 'name', label: 'Category Name', required: true, placeholder: 'e.g. Hematology' },
      { name: 'shortName', label: 'Short Name' },
      { name: 'printSerialNo', label: 'Print Serial No', type: 'number' },
      { name: 'taxPercent', label: 'Tax %', type: 'number' },
      { name: 'rateEditable', label: 'Rate editable', type: 'boolean' },
      { name: 'nightCharge', label: 'Night charge', type: 'boolean' },
      { name: 'description', label: 'Description', multiline: true },
    ],
    columns: [
      { field: 'code', label: 'Code' },
      { field: 'name', label: 'Category' },
      { field: 'shortName', label: 'Short Name' },
      { field: 'parentName', label: 'Under' },
      { field: 'taxPercent', label: 'Tax %' },
      { field: 'isActive', label: 'Status' },
    ],
  },
  [MasterType.TEST_GROUP]: {
    fields: [
      { name: 'name', label: 'Group Name', required: true, placeholder: 'e.g. Liver Profile' },
      { name: 'shortName', label: 'Short Name' },
      { name: 'printSerialNo', label: 'Print Serial No', type: 'number' },
      { name: 'rateEditable', label: 'Rate editable', type: 'boolean' },
      { name: 'nightCharge', label: 'Night charge', type: 'boolean' },
      { name: 'description', label: 'Description', multiline: true },
    ],
    columns: [
      { field: 'code', label: 'Code' },
      { field: 'name', label: 'Group' },
      { field: 'shortName', label: 'Short Name' },
      { field: 'printSerialNo', label: 'Print Sr' },
      { field: 'isActive', label: 'Status' },
    ],
  },
};

const queryKeys = {
  values: (master: MasterType) => ['diagnosticMasterValues', master],
};

export default function MasterManager() {
  const masterTypes = Object.values(MasterType);
  const [selectedMaster, setSelectedMaster] = useState<MasterType>(MasterType.UNIT);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingValue, setEditingValue] = useState<MasterValue | null>(null);
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data: values = [], isLoading, isError, error } = useQuery<MasterValue[]>({
    queryKey: queryKeys.values(selectedMaster),
    queryFn: () => diagnosticTestService.listMasterValues(selectedMaster),
  });

  const baseConfig = MASTER_CONFIG[selectedMaster] ?? DEFAULT_CONFIG;
  const config = selectedMaster === MasterType.TEST_CATEGORY
    ? {
        ...baseConfig,
        fields: [
          ...baseConfig.fields,
          {
            name: 'parentId' as const,
            label: 'Under category',
            type: 'select' as const,
            options: values
              .filter((item) => item.id !== editingValue?.id)
              .map((item) => ({ value: String(item.id), label: item.name })),
          },
        ],
      }
    : baseConfig;

  const filteredValues = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return values;
    return values.filter((item) =>
      [item.name, item.shortName, item.description, item.code, item.numericCode, item.parentName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [values, search]);

  const saveMutation = useMutation({
    mutationFn: (form: MasterFormValues) => {
      const payload: MasterValueRequest = {
        name: form.name,
        shortName: form.shortName,
        description: form.description,
        numericCode: form.numericCode,
        printSerialNo: form.printSerialNo ? Number(form.printSerialNo) : undefined,
        taxPercent: form.taxPercent ? Number(form.taxPercent) : undefined,
        rateEditable: form.rateEditable,
        nightCharge: form.nightCharge,
        parentId: form.parentId ? Number(form.parentId) : undefined,
        isActive: form.isActive,
      };
      return editingValue
        ? diagnosticTestService.updateMasterValue(selectedMaster, editingValue.id, payload)
        : diagnosticTestService.createMasterValue(selectedMaster, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.values(selectedMaster) });
      showToast(editingValue ? 'Master updated successfully' : 'Master added successfully', 'success');
      setDialogOpen(false);
      setEditingValue(null);
    },
    onError: (err: unknown) => showToast(readApiError(err, 'Unable to save master'), 'error'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ row, isActive }: { row: MasterValue; isActive: boolean }) =>
      diagnosticTestService.updateMasterValueStatus(selectedMaster, row.id, isActive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.values(selectedMaster) });
      showToast('Master status updated', 'success');
    },
    onError: (err: unknown) => showToast(readApiError(err, 'Unable to update status'), 'error'),
  });

  const openAdd = () => {
    setEditingValue(null);
    setDialogOpen(true);
  };

  const openEdit = (row: MasterValue) => {
    setEditingValue(row);
    setDialogOpen(true);
  };

  const handleMasterChange = (master: MasterType) => {
    setSelectedMaster(master);
    setSearch('');
    setEditingValue(null);
    setDialogOpen(false);
  };

  return (
    <Box>
      <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.2 }}>MASTER TYPES</Typography>
      <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mb: 2 }}>
        {masterTypes.map((master) => (
          <Button
            key={master}
            variant={selectedMaster === master ? 'contained' : 'outlined'}
            onClick={() => handleMasterChange(master)}
            sx={{ borderRadius: 2, textTransform: 'none' }}
          >
            {MASTER_LABELS[master]}
          </Button>
        ))}
      </Stack>

      <Divider sx={{ mb: 2 }} />

      <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'stretch', sm: 'center' }} justifyContent="space-between" spacing={1.5} sx={{ mb: 1.5 }}>
        <Box>
          <Typography variant="h6" fontWeight={700}>{MASTER_LABELS[selectedMaster]} Master</Typography>
          <Typography variant="caption" color="text.secondary">{filteredValues.length} records</Typography>
        </Box>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
          <TextField
            size="small"
            placeholder="Search records..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> }}
          />
          <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}>Add New</Button>
        </Stack>
      </Stack>

      {isError && <Alert severity="error" sx={{ mb: 1 }}>{readApiError(error, `Unable to load ${MASTER_LABELS[selectedMaster]}.`)}</Alert>}
      {isLoading ? (
        <Stack alignItems="center" sx={{ py: 4 }}><CircularProgress size={26} /></Stack>
      ) : (
        <MasterGrid
          rows={filteredValues}
          columns={config.columns}
          fields={config.fields}
          loading={false}
          savingStatus={statusMutation.isPending}
          onEdit={openEdit}
          onToggleStatus={(row) => statusMutation.mutate({ row, isActive: !row.isActive })}
        />
      )}

      <Alert severity="info" sx={{ mt: 1.5 }}>
        Records are deactivated instead of permanently deleted to preserve existing diagnostic history.
      </Alert>

      <MasterFormDialog
        open={dialogOpen}
        title={MASTER_LABELS[selectedMaster]}
        fields={config.fields}
        editingValue={editingValue}
        saving={saveMutation.isPending}
        onClose={() => setDialogOpen(false)}
        onSubmit={(form) => saveMutation.mutate(form)}
      />
    </Box>
  );
}
