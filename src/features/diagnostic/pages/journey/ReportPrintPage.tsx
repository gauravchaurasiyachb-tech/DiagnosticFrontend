import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Box, Button, GlobalStyles, Paper, Stack, ToggleButton, ToggleButtonGroup } from '@mui/material';
import PrintIcon from '@mui/icons-material/Print';
import { useQuery } from '@tanstack/react-query';
import { labOrderService } from '../../services/labOrderService';
import type { LabOrder } from '../../types/lab.types';
import { btn, card, message, Page, Grid, orderHeads, orderWords, orderCells } from '../../components/labUi';

// Header image: put your file at public/report-header.png (full width of an A4 page).
import HEADER_SRC from '../../../../img/report-header.png';
import FOOTER_SRC from '../../../../img/report-footer.png';

const date = (value?: string) => (value ? new Date(value).toLocaleString('en-IN') : '-');
const cell = { borderBottom: '1px solid #ccc', padding: '3px 6px', textAlign: 'left', verticalAlign: 'top' } as const;

// thead repeats on every printed page, so the header does too.
export function Report({ order }: { order: LabOrder }) {
  const [noHeader, setNoHeader] = useState(false);
  const [noFooter, setNoFooter] = useState(false);
  const details = [
    ['Patient', order.patientName || '-'], ['UHID', order.patientUhid],
    ['Order No.', order.orderNumber], ['Doctor', order.doctorName || '-'],
    ['Registered', date(order.createdAt)], ['Collected', date(order.collectedAt)],
    ['Approved', date(order.approvedAt)], ['Priority', order.priority],
  ];
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', color: '#000', fontFamily: 'Arial, sans-serif', fontSize: '10pt' }}>
      <thead><tr><td>
        {noHeader
          ? <div style={{ height: '35mm' }} />
          : <img src={HEADER_SRC} alt="" onError={() => setNoHeader(true)} style={{ display: 'block', width: '100%', maxHeight: '40mm', objectFit: 'contain' }} />}
      </td></tr></thead>
      <tbody><tr><td>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 16px', borderTop: '1.5px solid #000', borderBottom: '1.5px solid #000', padding: '6px 0', marginTop: 6 }}>
          {details.map(([label, value]) => <div key={label}><b>{label}:</b> {value}</div>)}
        </div>
        {order.tests.map((test) => (
          <div key={test.id} style={{ marginTop: 14 }}>
            <div style={{ fontWeight: 700, fontSize: '11pt', marginBottom: 4, breakAfter: 'avoid' }}>{test.testName}</div>
            {!!test.results?.length && (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr>{['Parameter', 'Result', 'Unit', 'Reference range'].map((head) => <th key={head} style={{ ...cell, borderBottom: '1px solid #000' }}>{head}</th>)}</tr></thead>
                <tbody>{test.results.map((result) => (
                  <tr key={result.id} style={{ breakInside: 'avoid' }}>
                    <td style={{ ...cell, width: '38%' }}>{result.parameterName}{result.remarks && <div style={{ fontSize: '8.5pt' }}>{result.remarks}</div>}</td>
                    <td style={{ ...cell, fontWeight: result.isAbnormal || result.isCritical ? 700 : 400 }}>{result.value}{result.isCritical ? ' (Critical)' : result.isAbnormal ? ' *' : ''}</td>
                    <td style={cell}>{result.unit || ''}</td>
                    <td style={cell}>{result.referenceRange || '-'}</td>
                  </tr>
                ))}</tbody>
              </table>
            )}
            {test.interpretation && <div style={{ whiteSpace: 'pre-wrap', marginTop: 4 }}>{test.interpretation}</div>}
          </div>
        ))}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '22mm', breakInside: 'avoid' }}>
          <span>Lab Technician</span><span>Pathologist / Authorised Signatory</span>
        </div>
      </td></tr></tbody>
      <tfoot><tr><td>
        {noFooter
          ? <div style={{ height: '35mm' }} />
          : <img src={FOOTER_SRC} alt="" onError={() => setNoFooter(true)} style={{ display: 'block', width: '100%', maxHeight: '40mm', objectFit: 'contain' }} />}
      </td></tr></tfoot>
    </table>
  );
}

export default function ReportPrintPage() {
  const [view, setView] = useState<'APPROVED' | 'RELEASED'>('APPROVED');
  const [order, setOrder] = useState<LabOrder | null>(null);
  const orders = useQuery<LabOrder[]>({ queryKey: ['labOrders', 'print', view], queryFn: () => labOrderService.getAll({ status: view }) });
  const rows = orders.data ?? [];

  return (
    <Page title="Report Print" subtitle={order ? 'Check the preview, then print' : 'Click a patient to open the report'} badge={`${rows.length} orders`}
      error={orders.isError ? message(orders.error, 'Could not load orders') : ''} done="" onDone={() => { }}>
      {!order ? (
        <>
          <ToggleButtonGroup exclusive size="small" value={view} onChange={(_, value) => value && setView(value)} sx={{ mb: 2, bgcolor: '#fff' }}>
            <ToggleButton value="APPROVED">Approved</ToggleButton>
            <ToggleButton value="RELEASED">Handed over</ToggleButton>
          </ToggleButtonGroup>
          <Grid key={view} rows={rows} loading={orders.isLoading} heads={orderHeads} words={orderWords}
            cells={(item) => orderCells(item, 'View report', () => setOrder(item))} onRow={setOrder} onEnter={setOrder} />
        </>
      ) : (
        <>
          <Stack direction="row" justifyContent="space-between" mb={1.5} sx={{ maxWidth: '210mm', mx: 'auto' }}>
            <Button sx={btn} onClick={() => setOrder(null)}>Back to list</Button>
            <Button variant="contained" sx={btn} startIcon={<PrintIcon />} onClick={() => window.print()}>Print report</Button>
          </Stack>
          <Paper elevation={0} sx={{ ...card, p: { xs: 1.5, md: '10mm' }, maxWidth: '210mm', mx: 'auto', overflowX: 'auto', bgcolor: '#fff' }}>
            <Report order={order} />
          </Paper>
          {/* Print copy sits directly under body, so sidebar and buttons never print. */}
          {createPortal(<Box className="report-print"><Report order={order} /></Box>, document.body)}
          <GlobalStyles styles={{
            '.report-print': { display: 'none' },
            '@media print': {
              '@page': { size: 'A4', margin: '10mm' },
              'body': { background: '#fff !important' },
              'body > *:not(.report-print)': { display: 'none !important' },
              '.report-print': { display: 'block' },
            },
          }} />
        </>
      )}
    </Page>
  );
}
