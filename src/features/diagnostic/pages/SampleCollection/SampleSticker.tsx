// Blood tube sticker (50mm x 25mm) with a Code 128 barcode of the order number.
import { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack } from '@mui/material';
import PrintIcon from '@mui/icons-material/Print';
import type { LabOrder } from '../../types/lab.types';

function Barcode({ value }: { value: string }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (ref.current) JsBarcode(ref.current, value, { format: 'CODE128', displayValue: false, margin: 10, height: 40, width: 2 });
  }, [value]);
  return <svg ref={ref} style={{ display: 'block', width: '100%', height: '9mm' }} />;
}

const line = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } as const;

export default function SampleStickerDialog({ order, onClose }: { order: LabOrder | null; onClose: () => void }) {
  const sheet = useRef<HTMLDivElement>(null);
  if (!order) return null;

  // One sticker per sample type, so each tube gets its own label.
  const types = [...new Set<string>(order.tests.map((test) => test.sampleType || order.sampleType || 'SAMPLE'))];

  const print = () => {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
    document.body.appendChild(frame);
    const win = frame.contentWindow!;
    win.document.write(`<style>@page{size:50mm 25mm;margin:0}body{margin:0}.sticker{width:calc(100% - 6mm)!important;max-width:44mm;margin:0 auto;border:0!important;break-inside:avoid;page-break-after:always}.sticker:last-child{page-break-after:auto}</style>${sheet.current?.innerHTML ?? ''}`);
    win.document.close();
    win.onafterprint = () => frame.remove();
    win.focus();
    win.print();
  };

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ fontWeight: 800, color: '#17325C' }}>Tube Stickers</DialogTitle>
      <DialogContent>
        <Stack ref={sheet} spacing={1.5} alignItems="center">
          {types.map((type) => (
            <div key={type} className="sticker" style={{ width: '44mm', height: '24mm', boxSizing: 'border-box', padding: '0.5mm 0', border: '1px dashed #999', background: '#fff', color: '#000', fontFamily: 'Arial, sans-serif', fontSize: '7pt', lineHeight: 1.15, overflow: 'hidden' }}>
              <div style={{ ...line, fontWeight: 700 }}>{order.patientName || order.patientUhid}{order.priority !== 'NORMAL' ? ` [${order.priority}]` : ''}</div>
              <div style={line}>UHID: {order.patientUhid}</div>
              <Barcode value={order.orderNumber} />
              <div style={{ ...line, fontWeight: 700 }}>{order.orderNumber} | {type}{types.length === 1 && order.containerType ? ` / ${order.containerType}` : ''}</div>
              <div style={line}>{order.tests.filter((t) => (t.sampleType || order.sampleType || 'SAMPLE') === type).map((t) => t.testName).join(', ')}</div>
              <div style={line}>{order.collectedAt ? new Date(order.collectedAt).toLocaleString('en-IN') : ''}</div>
            </div>
          ))}
        </Stack>
        <Box sx={{ mt: 1.5, fontSize: 12, color: '#788BA5' }}>Label size 50 × 25 mm. In the print window, keep scale at 100%.</Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose}>Close</Button>
        <Button variant="contained" startIcon={<PrintIcon />} onClick={print}>Print Sticker</Button>
      </DialogActions>
    </Dialog>
  );
}