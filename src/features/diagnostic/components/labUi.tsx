import { createContext, useContext, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';
import { readApiError } from '../../../shared/services/apiError';
import type { LabOrder } from '../types/lab.types';
import { COLORS, inputSx, navyBand } from './pageTheme';

// Right side of the page header. The grid places its search box here.
const SearchSlot = createContext<HTMLElement | null>(null);

export const card = { border: `1px solid ${COLORS.border}`, borderRadius: 3, backgroundColor: COLORS.surface };
export const btn = { textTransform: 'none', borderRadius: 2, fontWeight: 700, boxShadow: 'none', whiteSpace: 'nowrap' } as const;
export const actionSx = { ...btn, borderRadius: 5, px: 1.75, color: '#16A36A', bgcolor: '#EAF8F1', '&:hover': { bgcolor: '#D6F1E4' } } as const;
export const text = { fullWidth: true, size: 'small', sx: inputSx } as const;
export const message = (err: unknown, fallback: string) => readApiError(err, fallback);

export function Page({ title, subtitle, badge, error, done, onDone, actions, children }: { title: string; subtitle: string; badge: string; error: string; done: string; onDone: () => void; actions?: ReactNode; children: ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  return (
    <SearchSlot.Provider value={slot}>
    <Box sx={{ minHeight: '100%', p: { xs: 1.5, md: 2.5 }, backgroundColor: COLORS.background }}>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', md: 'center' }} gap={2} sx={{ ...navyBand, mb: 2 }}>
        <Box>
          <Typography fontSize={{ xs: 23, md: 27 }} fontWeight={800} color={COLORS.navy}>{title}</Typography>
          <Typography fontSize={13} color={COLORS.muted} mt={0.5}>{subtitle} · {badge}</Typography>
        </Box>
        <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1.5}>
          {actions}
          <Box ref={setSlot} sx={{ flex: 1, minWidth: { md: 360 }, '&:empty': { display: 'none' } }} />
        </Stack>
      </Stack>
      {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>{error}</Alert>}
      {children}
      <Dialog open={!!done} onClose={onDone} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ fontWeight: 800, color: COLORS.navy }}>Done</DialogTitle>
        <DialogContent>{done}</DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}><Button variant="contained" sx={btn} onClick={onDone}>OK</Button></DialogActions>
      </Dialog>
    </Box>
    </SearchSlot.Provider>
  );
}

// Header tabs, for example To Collect / Collected.
export function ViewTabs<T extends string>({ value, onChange, options }: { value: T; onChange: (value: T) => void; options: [T, string][] }) {
  return (
    <ToggleButtonGroup exclusive size="small" value={value} onChange={(_, next) => next && onChange(next)}
      sx={{ bgcolor: '#fff', '& .MuiToggleButton-root': { px: 2, textTransform: 'none', fontWeight: 700, color: COLORS.muted }, '& .Mui-selected, & .Mui-selected:hover': { bgcolor: `${COLORS.navy} !important`, color: '#fff !important' } }}>
      {options.map(([key, label]) => <ToggleButton key={key} value={key}>{label}</ToggleButton>)}
    </ToggleButtonGroup>
  );
}

// Searchable, paged table. Enter opens an exact order number (works with a barcode scanner).
export function Grid<T extends { id: number; orderNumber?: string }>({ rows, loading, heads, cells, words, onEnter, onUnlisted, onRow, onScan, scanner, searchLabel = 'Search patient, UHID, order number...', sizes = [10] }: {
  rows: T[]; loading: boolean; heads: string[]; cells: (row: T) => ReactNode[]; words: (row: T) => (string | undefined)[];
  onEnter?: (row: T) => void; onUnlisted?: (code: string) => void; onRow?: (row: T) => void; onScan?: (code: string) => void; scanner?: boolean; searchLabel?: string; sizes?: number[];
}) {
  const slot = useContext(SearchSlot);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(sizes[0]);
  const term = search.trim().toLowerCase();
  const found = rows.filter((row) => !term || words(row).some((word) => word?.toLowerCase().includes(term)));
  const current = Math.min(page, Math.max(0, Math.ceil(found.length / size) - 1));
  const enter = () => {
    if (onScan) { if (term) { onScan(search.trim()); setSearch(''); setPage(0); } return; }
    const row = rows.find((item) => item.orderNumber?.toLowerCase() === term);
    if (row && onEnter) { onEnter(row); setSearch(''); }
  };
  return (
    <Paper elevation={0} sx={{ ...card, overflow: 'hidden' }}>
      {slot && createPortal(<Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
        <TextField size="small" autoFocus={scanner} sx={{ width: { xs: '100%', sm: 360 }, '& .MuiOutlinedInput-root': { borderRadius: 3, bgcolor: '#fff' } }}
          InputProps={{ startAdornment: scanner ? <QrCodeScannerIcon sx={{ mr: 1, color: 'action.active' }} /> : <SearchIcon sx={{ mr: 1, color: 'action.active' }} /> }}
          placeholder={scanner ? 'Search or scan barcode...' : searchLabel} inputProps={{ 'aria-label': 'Search' }} value={search}
          onChange={(event) => { setSearch(event.target.value); setPage(0); }} onKeyDown={(event) => event.key === 'Enter' && enter()} />
        {onUnlisted && term && found.length === 0 && <Button sx={btn} variant="outlined" onClick={() => onUnlisted(search.trim())}>Use this order number</Button>}
      </Stack>, slot)}
      <TableContainer>
        <Table size="small">
          <TableHead sx={{ bgcolor: '#F3F7FF' }}><TableRow>{heads.map((head) => <TableCell key={head} sx={{ py: 1.5, fontWeight: 700, color: COLORS.navy }}>{head}</TableCell>)}</TableRow></TableHead>
          <TableBody>
            {(loading || found.length === 0) && <TableRow><TableCell colSpan={heads.length} align="center" sx={{ py: 5 }}>{loading ? <CircularProgress size={24} /> : 'No records found'}</TableCell></TableRow>}
            {found.slice(current * size, (current + 1) * size).map((row) => <TableRow key={row.id} hover onClick={onRow && (() => onRow(row))} sx={{ cursor: onRow ? 'pointer' : 'default' }}>{cells(row).map((cell, index) => <TableCell key={index} sx={{ py: 1.2, color: COLORS.text }}>{cell}</TableCell>)}</TableRow>)}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination component="div" count={found.length} page={current} rowsPerPage={size} rowsPerPageOptions={sizes} onRowsPerPageChange={(event) => { setSize(Number(event.target.value)); setPage(0); }} onPageChange={(_, next) => setPage(next)} />
    </Paper>
  );
}

export const orderHeads = ['Order #', 'Patient', 'Tests', 'Action'];
export const orderWords = (order: LabOrder) => [order.orderNumber, order.patientName, order.patientUhid];
export const orderCells = (order: LabOrder, label: string, onClick: () => void) => [
  <b>{order.orderNumber}</b>,
  <>{order.patientName}<Typography variant="caption" display="block" color={COLORS.muted}>{order.patientUhid}</Typography></>,
  order.tests.map((test) => test.testName).join(', '),
  <Button size="small" sx={actionSx} onClick={onClick}>{label}</Button>,
];