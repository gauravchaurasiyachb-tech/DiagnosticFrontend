import { useState } from 'react';
import { Autocomplete, Box, Button, Dialog, DialogContent, IconButton, Stack, TextField, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { diagnosticWorkbenchService } from '../../services/diagnosticWorkbenchService';
import { labOrderService } from '../../services/labOrderService';
import { btn, text, message, Page, Grid, ViewTabs } from '../../components/labUi';

const empty = { itemName: '', quantity: '', unit: '', orderNumber: '', note: '' };
const date = (value: string) => new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export default function ConsumptionPage() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<'ENTRIES' | 'ITEMS'>('ENTRIES');
  const [form, setForm] = useState<typeof empty | null>(null);
  const [done, setDone] = useState('');
  const entries = useQuery({ queryKey: ['labConsumption'], queryFn: () => diagnosticWorkbenchService.consumption() });
  const orders = useQuery({ queryKey: ['labOrders'], queryFn: () => labOrderService.getAll(), enabled: !!form });
  const rows = entries.data ?? [];
  const items = Array.from(new Set(rows.map((row) => row.itemName)));

  // Totals are kept per item and unit, so "ml" and "piece" are never added together.
  const totals = Object.values(rows.reduce<Record<string, { id: number; itemName: string; unit: string; quantity: number; count: number; last: string }>>((all, row) => {
    const key = `${row.itemName.toLowerCase()}|${row.unit || ''}`;
    const item = (all[key] ??= { id: row.id, itemName: row.itemName, unit: row.unit || '', quantity: 0, count: 0, last: row.createdAt });
    item.quantity += Number(row.quantity);
    item.count += 1;
    if (row.createdAt > item.last) item.last = row.createdAt;
    return all;
  }, {}));

  const save = useMutation({
    mutationFn: () => {
      const quantity = Number(form!.quantity);
      if (!form!.itemName.trim()) throw new Error('Item name is required');
      if (!form!.quantity.trim() || Number.isNaN(quantity) || quantity <= 0) throw new Error('Quantity must be greater than zero');
      return diagnosticWorkbenchService.consume({ itemName: form!.itemName.trim(), quantity, unit: form!.unit.trim(), orderNumber: form!.orderNumber.trim(), note: form!.note.trim() || undefined });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['labConsumption'] });
      setForm(null);
      setDone('Consumption recorded.');
    },
  });

  const set = (key: keyof typeof empty, value: string) => setForm((now) => now && { ...now, [key]: value });
  const input = (key: keyof typeof empty, label: string, extra?: object) => (
    <TextField {...text} fullWidth label={label} value={form![key]} onChange={(event) => set(key, event.target.value)} {...extra} />
  );
  const free = (key: 'itemName' | 'unit' | 'orderNumber', label: string, options: string[]) => (
    <Autocomplete freeSolo options={options} inputValue={form![key]} onInputChange={(_, value) => set(key, value)}
      renderInput={(params) => <TextField {...params} label={label} size="small" />} />
  );

  return (
    <Page title="Sample Consumption" subtitle="Reagent and material used in the lab" badge={view === 'ENTRIES' ? `${rows.length} entries` : `${totals.length} items`}
      error={entries.isError ? message(entries.error, 'Could not load consumption') : ''} done={done} onDone={() => setDone('')}
      actions={<>
        <ViewTabs value={view} onChange={setView} options={[['ENTRIES', 'Entries'], ['ITEMS', 'Item-wise total']]} />
        <Button variant="contained" sx={btn} startIcon={<AddIcon />} onClick={() => { save.reset(); setForm(empty); }}>Record Consumption</Button>
      </>}>
      {view === 'ENTRIES' ? (
        <Grid key="entries" rows={rows} loading={entries.isLoading} sizes={[10, 25, 50]} searchLabel="Search item or order number..."
          heads={['Date', 'Item', 'Quantity', 'Order', 'Note']}
          words={(row) => [row.itemName, row.orderNumber]}
          cells={(row) => [date(row.createdAt), <b>{row.itemName}</b>, `${row.quantity} ${row.unit || ''}`, row.orderNumber || '-', row.note || '-']} />
      ) : (
        <Grid key="items" rows={totals} loading={entries.isLoading} sizes={[10, 25, 50]} searchLabel="Search item..."
          heads={['Item', 'Total used', 'Times', 'Last used']}
          words={(row) => [row.itemName]}
          cells={(row) => [<b>{row.itemName}</b>, `${Math.round(row.quantity * 100) / 100} ${row.unit}`, row.count, date(row.last)]} />
      )}

      {form && (
        <Dialog open onClose={() => setForm(null)} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: '10px', overflow: 'hidden' } }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ px: 4, py: 2.5, color: '#fff', bgcolor: '#17325C' }}>
            <Typography fontSize={22} fontWeight={800}>Record Consumption</Typography>
            <IconButton aria-label="Close" onClick={() => setForm(null)} sx={{ color: '#fff' }}><CloseIcon /></IconButton>
          </Stack>
          <DialogContent sx={{ px: 4, py: 0, bgcolor: '#F5F8FD' }}>
            {save.isError && <Typography color="error" variant="body2" mt={2}>{message(save.error, 'Could not record consumption')}</Typography>}
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2.5, py: 3, '& .wide': { gridColumn: '1 / -1' }, '& .MuiOutlinedInput-root': { bgcolor: '#fff', minHeight: 48 } }}>
              {free('itemName', 'Item name *', items)}
              {free('orderNumber', 'Lab order number (optional)', (orders.data ?? []).map((order) => order.orderNumber))}
              {input('quantity', 'Quantity *', { type: 'number' })}
              {free('unit', 'Unit', ['ml', 'µl', 'piece', 'test', 'strip', 'film', 'g'])}
              {input('note', 'Note', { multiline: true, minRows: 2, className: 'wide' })}
            </Box>
          </DialogContent>
          <Stack direction="row" justifyContent="flex-end" spacing={1.5} sx={{ px: 4, py: 2, borderTop: '1px solid #E6EDF6' }}>
            <Button variant="outlined" sx={{ ...btn, px: 3 }} onClick={() => setForm(null)}>Cancel</Button>
            <Button variant="contained" sx={{ ...btn, px: 5 }} disabled={save.isPending} onClick={() => save.mutate()}>Save</Button>
          </Stack>
        </Dialog>
      )}
    </Page>
  );
}