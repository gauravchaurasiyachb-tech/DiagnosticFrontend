import { useState } from 'react';
import { Button, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material';
import PrintIcon from '@mui/icons-material/Print';
import { useQuery } from '@tanstack/react-query';
import { useAppContextStore } from '../../../context/store/appContextStore';
import { labOrderService } from '../../services/labOrderService';
import type { LabOrder } from '../../types/lab.types';
import { btn, card, message, Page, text } from '../../components/labUi';
import headerImage from '../../../../img/report-header.png';

type Row = (string | number)[];
type Report = { title: string; heads: string[]; rows: (orders: LabOrder[]) => Row[]; total?: number[] };

const day = (value: string) => value.slice(0, 10);
const money = (value: number) => Number(value.toFixed(2));

// Group items by a key and add up count and amount.
function summary(items: [string, number][]): Row[] {
  const map = new Map<string, [number, number]>();
  items.forEach(([key, amount]) => {
    const [count, sum] = map.get(key) ?? [0, 0];
    map.set(key, [count + 1, sum + amount]);
  });
  return [...map].sort((a, b) => b[1][1] - a[1][1]).map(([key, [count, sum]]) => [key, count, money(sum)]);
}

const active = (orders: LabOrder[]) => orders.filter((o) => o.status !== 'CANCELLED');

const REPORTS: Record<string, Report> = {
  register: {
    title: 'Order Register',
    heads: ['Date', 'Order #', 'UHID', 'Patient', 'Tests', 'Status', 'Gross', 'Discount', 'Net'],
    rows: (orders) => active(orders).map((o) => [day(o.createdAt), o.orderNumber, o.patientUhid, o.patientName ?? '', o.tests.map((t) => t.testName).join(', '), o.status, money(o.totalAmount), money(o.discount), money(o.netAmount)]),
    total: [6, 7, 8],
  },
  pending: {
    title: 'Pending Reports',
    heads: ['Date', 'Order #', 'UHID', 'Patient', 'Tests', 'Priority', 'Status'],
    rows: (orders) => active(orders).filter((o) => o.status !== 'RELEASED').map((o) => [day(o.createdAt), o.orderNumber, o.patientUhid, o.patientName ?? '', o.tests.map((t) => t.testName).join(', '), o.priority, o.status]),
  },
  test: {
    title: 'Test-wise Summary',
    heads: ['Test', 'Count', 'Amount (before discount)'],
    rows: (orders) => summary(active(orders).flatMap((o) => o.tests.map((t): [string, number] => [t.testName, t.price]))),
    total: [1, 2],
  },
  doctor: {
    title: 'Doctor-wise Referral',
    heads: ['Doctor', 'Orders', 'Net Amount'],
    rows: (orders) => summary(active(orders).map((o) => [o.doctorName || 'Self / Not given', o.netAmount])),
    total: [1, 2],
  },
  payment: {
    title: 'Payment Mode-wise Billing',
    heads: ['Payment Mode', 'Orders', 'Net Billed'],
    rows: (orders) => summary(active(orders).map((o) => [o.paymentMode, o.netAmount])),
    total: [1, 2],
  },
  cancelled: {
    title: 'Cancelled Orders',
    heads: ['Date', 'Order #', 'UHID', 'Patient', 'Net', 'Remarks'],
    rows: (orders) => orders.filter((o) => o.status === 'CANCELLED').map((o) => [day(o.createdAt), o.orderNumber, o.patientUhid, o.patientName ?? '', money(o.netAmount), o.remarks ?? '']),
    total: [4],
  },
};

const escapeHtml = (value: string | number) => String(value).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function print(title: string, info: string, heads: string[], rows: Row[]) {
  const popup = window.open('', '_blank');
  if (!popup) return false;
  const tr = (cells: Row, tag: string) => `<tr>${cells.map((c) => `<${tag}>${escapeHtml(c)}</${tag}>`).join('')}</tr>`;
  popup.document.write(`<!doctype html><title>${escapeHtml(title)}</title><style>
    @page{size:A4 landscape;margin:10mm}body{font:11px Arial,sans-serif;margin:0}img{width:100%}h2{margin:8px 0 2px}
    table{width:100%;border-collapse:collapse;margin-top:8px}th,td{border:1px solid #999;padding:4px;text-align:left}thead{display:table-header-group}tr{break-inside:avoid}</style>
    <img src="${new URL(headerImage, window.location.origin).href}"><h2>${escapeHtml(title)}</h2><div>${escapeHtml(info)}</div>
    <table><thead>${tr(heads, 'th')}</thead><tbody>${rows.map((r) => tr(r, 'td')).join('')}</tbody></table>`);
  popup.document.close();
  popup.onload = () => { popup.focus(); popup.print(); };
  return true;
}

export default function DiagnosticReportsPage() {
  const site = useAppContextStore((state) => state.selectedSite);
  const today = new Date().toLocaleDateString('en-CA');
  const [key, setKey] = useState('register');
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [blocked, setBlocked] = useState('');
  const orders = useQuery({ queryKey: ['diagnostic-report-orders'], queryFn: () => labOrderService.getAll(), staleTime: 0 });

  const report = REPORTS[key];
  const selected = (orders.data ?? []).filter((o) => o.siteId === site?.id && day(o.createdAt) >= from && day(o.createdAt) <= to);
  const rows = report.rows(selected);
  if (report.total && rows.length) {
    rows.push(report.heads.map((_, i) => (i === 0 ? 'TOTAL' : report.total!.includes(i) ? money(rows.reduce((sum, r) => sum + Number(r[i]), 0)) : '')));
  }
  const info = `${site?.name ?? ''} | ${from} to ${to}`;

  return (
    <Page title="Reports" subtitle="Diagnostic reports" badge={report.title} done="" onDone={() => undefined}
      error={blocked || (orders.isError ? message(orders.error, 'Could not load orders') : '')}
      actions={<Button variant="contained" sx={btn} startIcon={<PrintIcon />} disabled={!rows.length || orders.isFetching}
        onClick={() => setBlocked(print(report.title, info, report.heads, rows) ? '' : 'Allow pop-ups in the browser to print.')}>Print</Button>}>
      <Paper elevation={0} sx={{ ...card, p: 2, mb: 2 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField {...text} select label="Report" value={key} onChange={(e) => setKey(e.target.value)}>
            {Object.entries(REPORTS).map(([value, item]) => <MenuItem key={value} value={value}>{item.title}</MenuItem>)}
          </TextField>
          <TextField {...text} type="date" label="From" InputLabelProps={{ shrink: true }} value={from} onChange={(e) => setFrom(e.target.value)} />
          <TextField {...text} type="date" label="To" InputLabelProps={{ shrink: true }} value={to} onChange={(e) => setTo(e.target.value)} />
        </Stack>
      </Paper>
      <Paper elevation={0} sx={card}>
        <TableContainer>
          <Table size="small">
            <TableHead><TableRow>{report.heads.map((h) => <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>)}</TableRow></TableHead>
            <TableBody>
              {rows.map((r, i) => <TableRow key={i}>{r.map((c, j) => <TableCell key={j}>{c}</TableCell>)}</TableRow>)}
            </TableBody>
          </Table>
        </TableContainer>
        {!rows.length && <Typography align="center" py={4}>{orders.isLoading ? 'Loading...' : 'No records found'}</Typography>}
      </Paper>
    </Page>
  );
}