import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Grid,
  MenuItem, Stack, TextField,
  ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../../../shared/hooks/useToast';
import { labOrderService } from '../../services/labOrderService';
import { readApiError } from '../../../../shared/services/apiError';
import type { LabOrder, SampleType } from '../../types/lab.types';
import { COLORS, inputSx } from '../../components/pageTheme';
import { actionSx, btn, Grid as OrderGrid, Page } from '../../components/labUi';
import SampleStickerDialog from './SampleSticker';

const sampleSchema = z.object({
  sampleType: z.string().min(1, 'Sample type is required'),
  containerType: z.string().min(1, 'Container type is required'),
  sampleVolume: z.string().optional(),
  collectionNotes: z.string().optional(),
});

type SampleFormData = z.infer<typeof sampleSchema>;

type ApiError = {
  response?: {
    data?: {
      message?: string;
    };
  };
};

const sampleTypes: SampleType[] = ['BLOOD', 'URINE', 'SERUM', 'PLASMA', 'CSF', 'STOOL', 'SPUTUM', 'TISSUE'];
const containerTypes = ['EDTA', 'SST', 'PLAIN', 'HEPARIN', 'CITRATE', 'STERILE', 'FORMALIN'];

export default function SampleCollection() {
  const [view, setView] = useState<'PENDING' | 'COLLECTED'>('PENDING');
  const [selectedOrder, setSelectedOrder] = useState<LabOrder | null>(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [sticker, setSticker] = useState<LabOrder | null>(null);
  const [undoOrder, setUndoOrder] = useState<LabOrder | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(null);
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { control, register, handleSubmit, reset, formState: { errors } } = useForm<SampleFormData>({
    resolver: zodResolver(sampleSchema),
    defaultValues: { sampleType: '', containerType: '', sampleVolume: '', collectionNotes: '' },
  });

  const pending = useQuery<LabOrder[]>({
    queryKey: ['labOrders', 'pending', 'collection'],
    queryFn: () => labOrderService.pendingCollection(),
    staleTime: 60 * 1000,
  });
  const collected = useQuery<LabOrder[]>({
    queryKey: ['labOrders', 'status', 'COLLECTED'],
    queryFn: () => labOrderService.getAll({ status: 'COLLECTED' }),
    staleTime: 60 * 1000,
  });
  const pendingRows = pending.data ?? [];
  const collectedRows = (collected.data ?? []).filter((order) => order.status === 'COLLECTED');
  const active = view === 'PENDING' ? pending : collected;
  const allRows = view === 'PENDING' ? pendingRows : collectedRows;

  const collectMutation = useMutation({
    mutationFn: (data: SampleFormData) => {
      if (!selectedOrder) {
        throw new Error('No order selected');
      }
      return labOrderService.collectSample(selectedOrder.id, {
        sampleType: data.sampleType as SampleType,
        containerType: data.containerType,
        sampleVolume: data.sampleVolume,
        collectionNotes: data.collectionNotes,
      });
    },
    onSuccess: (data) => {
      setSticker(data);
      setNotice({ type: 'success', text: `Sample collected: ${data.orderNumber}` });
      showToast('Sample collected successfully!', 'success');
      queryClient.invalidateQueries({ queryKey: ['labOrders'] });
      setOpenDialog(false);
      setSelectedOrder(null);
      reset();
    },
    onError: (err: ApiError) => {
      setNotice({ type: 'error', text: readApiError(err, 'Collection failed') });
      setOpenDialog(false);
      showToast(readApiError(err, 'Collection failed'), 'error');
    },
  });

  const undoMutation = useMutation({
    mutationFn: (order: LabOrder) => labOrderService.updateStatus(order.id, 'REGISTERED'),
    onSuccess: (data) => {
      setNotice({ type: 'success', text: `Collection removed: ${data.orderNumber}` });
      queryClient.invalidateQueries({ queryKey: ['labOrders'] });
    },
    onError: (err: ApiError) => setNotice({ type: 'error', text: readApiError(err, 'Could not discollect the sample') }),
    onSettled: () => setUndoOrder(null),
  });

  const handleCollect = (order: LabOrder) => {
    setSelectedOrder(order);
    reset({ sampleType: order.tests[0]?.sampleType || '', containerType: '', sampleVolume: '', collectionNotes: '' });
    setOpenDialog(true);
  };

  const onSubmit = (data: SampleFormData) => collectMutation.mutate(data);

  // A USB barcode scanner types the code and presses Enter.
  const handleScan = (value: string) => {
    const code = value.toUpperCase();
    const match = (order: LabOrder) => order.orderNumber.toUpperCase() === code;
    const toCollect = pendingRows.find(match);
    const done = collectedRows.find(match);
    setNotice(null);
    if (toCollect) { setView('PENDING'); handleCollect(toCollect); }
    else if (done) { setView('COLLECTED'); setSticker(done); }
    else setNotice({ type: 'warning', text: `No order found for ${code}` });
  };

  const selectField = (name: 'sampleType' | 'containerType', label: string, options: string[]) => (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <TextField {...field} inputRef={field.ref} select fullWidth size="small" required label={label} error={!!errors[name]} helperText={errors[name]?.message} sx={inputSx}>
          {options.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
        </TextField>
      )}
    />
  );

  return (
    <Page title="Sample Collection" subtitle="Collect samples and print tube stickers" badge={`${allRows.length} orders`}
      error={active.isError ? readApiError(active.error, 'Could not load orders') : ''} done="" onDone={() => {}}
      actions={
        <ToggleButtonGroup exclusive size="small" value={view} onChange={(_, value) => value && setView(value)}
          sx={{ bgcolor: '#fff', '& .MuiToggleButton-root': { px: 2, textTransform: 'none', fontWeight: 700, color: COLORS.muted }, '& .Mui-selected, & .Mui-selected:hover': { bgcolor: `${COLORS.navy} !important`, color: '#fff !important' } }}>
          <ToggleButton value="PENDING">To Collect ({pendingRows.length})</ToggleButton>
          <ToggleButton value="COLLECTED">Collected ({collectedRows.length})</ToggleButton>
        </ToggleButtonGroup>
      }>
      {notice && <Alert severity={notice.type} onClose={() => setNotice(null)} sx={{ mb: 2, borderRadius: 2 }}>{notice.text}</Alert>}

      <OrderGrid key={view} rows={allRows} loading={active.isLoading} sizes={[10, 25, 50]} scanner onScan={handleScan}
        heads={['Order', 'Patient', 'Tests', 'Sample Type', 'Priority', 'Action']}
        words={(order) => [order.patientName, order.patientUhid, order.orderNumber, ...order.tests.map((test) => test.testName)]}
        cells={(order) => [
          <b>{order.orderNumber}</b>,
          <>{order.patientName}<Typography variant="caption" display="block" color={COLORS.muted}>{order.patientUhid}</Typography></>,
          order.tests.map((test) => test.testName).join(', '),
          order.sampleType || order.tests[0]?.sampleType,
          <Chip size="small" label={order.priority} color={order.priority === 'NORMAL' ? 'default' : 'error'} variant="outlined" />,
          view === 'PENDING' ? (
            <Button size="small" sx={actionSx} onClick={() => handleCollect(order)}>Collect</Button>
          ) : (
            <Stack direction="row" spacing={1}>
              <Button size="small" sx={actionSx} onClick={() => setSticker(order)}>Sticker</Button>
              <Button size="small" variant="outlined" color="error" sx={{ ...btn, borderRadius: 5 }} onClick={() => setUndoOrder(order)}>Discollect</Button>
            </Stack>
          ),
        ]} />

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ fontWeight: 800, color: COLORS.navy }}>Collect Sample: {selectedOrder?.orderNumber}</DialogTitle>
        <DialogContent>
          <Box component="form" id="sample-form" noValidate onSubmit={handleSubmit(onSubmit)} sx={{ pt: 1 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>{selectField('sampleType', 'Sample Type', sampleTypes)}</Grid>
              <Grid item xs={12} sm={6}>{selectField('containerType', 'Container Type', containerTypes)}</Grid>
              <Grid item xs={12}><TextField fullWidth size="small" sx={inputSx} label="Sample Volume" placeholder="e.g., 5 ml" {...register('sampleVolume')} /></Grid>
              <Grid item xs={12}><TextField fullWidth size="small" sx={inputSx} multiline rows={2} label="Collection Notes" {...register('collectionNotes')} /></Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button sx={btn} onClick={() => setOpenDialog(false)}>Cancel</Button>
          <Button type="submit" form="sample-form" variant="contained" sx={btn} disabled={collectMutation.isPending}>
            {collectMutation.isPending ? <CircularProgress size={22} /> : 'Confirm Collection'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!undoOrder} onClose={() => setUndoOrder(null)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ fontWeight: 800, color: COLORS.navy }}>Discollect this sample?</DialogTitle>
        <DialogContent>{undoOrder?.orderNumber} will move back to To Collect.</DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button sx={btn} onClick={() => setUndoOrder(null)}>Cancel</Button>
          <Button variant="contained" color="error" sx={btn} disabled={undoMutation.isPending} onClick={() => undoOrder && undoMutation.mutate(undoOrder)}>Discollect</Button>
        </DialogActions>
      </Dialog>

      <SampleStickerDialog order={sticker} onClose={() => setSticker(null)} />
    </Page>
  );
}