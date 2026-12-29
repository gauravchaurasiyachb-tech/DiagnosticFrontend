import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PrintIcon from '@mui/icons-material/Print';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { Report } from './ReportPrintPage';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import { Box, Button, Dialog, DialogContent, GlobalStyles, IconButton, Stack, TextField, Typography } from '@mui/material';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import EmailIcon from '@mui/icons-material/Email';
import SmsIcon from '@mui/icons-material/Sms';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { labOrderService } from '../../services/labOrderService';
import { diagnosticJourneyService } from '../../services/diagnosticJourneyService';
import { uhidService } from '../../../patients/services/uhidService';
import type { LabOrder } from '../../types/lab.types';
import { btn, ViewTabs, text, message, Page, Grid, orderHeads, orderWords, orderCells } from '../../components/labUi';
import HandshakeIcon from '@mui/icons-material/Handshake';

const HOSPITAL = 'Rishi Ai Tech Demonstration Hospital';
// Use the same folder as the header image.
const FOOTER_SRC = `${import.meta.env.BASE_URL}report-footer.png`;
const soft = (color: string, bg: string) => ({ ...btn, color, bgcolor: bg, borderRadius: 5, '&:hover': { bgcolor: bg, filter: 'brightness(0.96)' } });

// Turns the on-screen preview into an A4 PDF.
async function makePdf(node: HTMLElement, name: string) {
    const canvas = await html2canvas(node, { scale: 2, backgroundColor: '#fff', useCORS: true });
    const pdf = new jsPDF('p', 'mm', 'a4');
    const height = (canvas.height * 190) / canvas.width;
    for (let top = 0, page = 0; top < height - 1; top += 277, page += 1) {
        if (page) pdf.addPage();
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 10, 10 - top, 190, height);
        pdf.setFillColor(255, 255, 255);
        pdf.rect(0, 0, 210, 10, 'F');
        pdf.rect(0, 287, 210, 10, 'F');
    }
    return new File([pdf.output('blob')], name, { type: 'application/pdf' });
}

function download(file: File) {
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Same content for the preview and the printed page.
function Sheet({ order }: { order: LabOrder }) {
    return (
        <>
            <Report order={order} />
            <img src={FOOTER_SRC} alt="" style={{ display: 'block', width: '100%' }} onError={(event) => { event.currentTarget.style.display = 'none'; }} />
        </>
    );
}

function Share({ order, onClose, onHandedOver }: { order: LabOrder; onClose: () => void; onHandedOver: (value: string) => void }) {
    const queryClient = useQueryClient();
    const [asking, setAsking] = useState(false);
    const [handedTo, setHandedTo] = useState('');
    const handover = useMutation({
        mutationFn: () => diagnosticJourneyService.handover(order.orderNumber, handedTo.trim()),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['labOrders'] });
            onHandedOver(`${order.orderNumber}: report handed over to ${handedTo.trim()}.`);
            onClose();
        },
    });
    const patient = useQuery({ queryKey: ['uhid', order.patientUhid], queryFn: () => uhidService.getByNumber(order.patientUhid) });
    const [mobileInput, setMobile] = useState<string | null>(null);
    const [emailInput, setEmail] = useState<string | null>(null);
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);
    const sheet = useRef<HTMLDivElement>(null);
    const p = patient.data;
    const mobile = mobileInput ?? p?.mobile ?? '';
    const email = emailInput ?? p?.email ?? '';
    const digits = mobile.replace(/\D/g, '').slice(-10);
    const body = `Dear ${order.patientName || 'Patient'}, your lab report (${order.orderNumber}) is ready at ${HOSPITAL}.`;
    const info = [
        ['UHID', order.patientUhid], ['Order No.', order.orderNumber],
        ['Age / Gender', `${p?.age ?? '-'} / ${p?.gender ?? '-'}`], ['Doctor', order.doctorName || '-'],
        ['Tests', order.tests.map((test) => test.testName).join(', ')], ['Address', [p?.address, p?.city, p?.pincode].filter(Boolean).join(', ') || '-'],
    ];

    const run = async (action: (file: File) => Promise<void> | void) => {
        if (!sheet.current) return;
        setBusy(true);
        setNote('');
        try {
            await action(await makePdf(sheet.current, `Report-${order.orderNumber}.pdf`));
        } catch (error) {
            if ((error as Error).name !== 'AbortError') setNote('Could not send. Use Download, then attach the PDF.');
        } finally {
            setBusy(false);
        }
    };
    // Phone and some desktop browsers can hand the PDF itself to WhatsApp or Mail.
    const send = () => run(async (file) => {
        if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: body });
        else { download(file); setNote('This browser cannot send files. PDF downloaded, please attach it.'); }
    });
    const open = (url: string) => run((file) => {
        download(file);
        setNote('PDF downloaded. Attach it in the message window.');
        window.location.href = url;
    });

    return (
        <Dialog open onClose={onClose} maxWidth="lg" fullWidth PaperProps={{ sx: { borderRadius: 4, overflow: 'hidden' } }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 3, py: 2, color: '#fff', background: 'linear-gradient(90deg, #17325C, #00897B)' }}>
                <Box>
                    <Typography fontSize={20} fontWeight={800}>{order.patientName}</Typography>
                    <Typography fontSize={12}>Report is ready to send</Typography>
                </Box>
                <IconButton aria-label="Close" onClick={onClose} sx={{ color: '#fff' }}><CloseIcon /></IconButton>
            </Stack>
            <DialogContent sx={{ bgcolor: '#F5F8FD' }}>
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} pt={1}>
                    <Stack spacing={1.5} sx={{ width: { md: 320 }, flexShrink: 0 }}>
                        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5, p: 2, bgcolor: '#fff', borderRadius: 3 }}>
                            {info.map(([label, value]) => (
                                <Box key={label}><Typography variant="caption" color="#788BA5">{label}</Typography><Typography fontSize={13} fontWeight={700} sx={{ wordBreak: 'break-word' }}>{value}</Typography></Box>
                            ))}
                        </Box>
                        <TextField {...text} label="Mobile number" value={mobile} onChange={(event) => setMobile(event.target.value)} />
                        <TextField {...text} label="Email" value={email} onChange={(event) => setEmail(event.target.value)} />
                        <Button variant="contained" sx={{ ...btn, borderRadius: 5 }} startIcon={<PrintIcon />} onClick={() => window.print()}>Print report</Button>
                        <Button sx={soft('#2F80FF', '#EDF4FF')} startIcon={<UploadFileIcon />} disabled={busy} onClick={() => run(download)}>Download report</Button>
                        <Button variant="outlined" sx={{ ...btn, borderRadius: 5 }} startIcon={<SendIcon />} disabled={busy} onClick={send}>{busy ? 'Preparing PDF...' : 'Send report'}</Button>
                        <Button sx={soft('#16A36A', '#EAF8F1')} startIcon={<WhatsAppIcon />} disabled={busy || digits.length !== 10} onClick={() => open(`https://wa.me/91${digits}?text=${encodeURIComponent(body)}`)}>WhatsApp</Button>
                        <Button sx={soft('#E05252', '#FFF0F0')} startIcon={<EmailIcon />} disabled={busy || !email.includes('@')} onClick={() => open(`mailto:${email}?subject=${encodeURIComponent(`Lab report ${order.orderNumber}`)}&body=${encodeURIComponent(body)}`)}>Email</Button>
                        <Button sx={soft('#8560D9', '#F3EEFF')} startIcon={<SmsIcon />} disabled={digits.length !== 10} onClick={() => { window.location.href = `sms:+91${digits}?body=${encodeURIComponent(body)}`; }}>Message on Mobile</Button>
                        {order.status === 'APPROVED' && !asking && (
                            <Button sx={soft('#B26A00', '#FFF6E8')} startIcon={<HandshakeIcon />} onClick={() => setAsking(true)}>Hand over</Button>
                        )}
                        {asking && (
                            <Stack spacing={1} sx={{ p: 1.5, bgcolor: '#FFF6E8', borderRadius: 3 }}>
                                <TextField {...text} autoFocus label="Handed to (patient / relative / ward / doctor)" value={handedTo} onChange={(event) => setHandedTo(event.target.value)} />
                                {handover.isError && <Typography color="error" variant="body2">{message(handover.error, 'Could not hand over')}</Typography>}
                                <Stack direction="row" justifyContent="flex-end" spacing={1}>
                                    <Button sx={btn} onClick={() => setAsking(false)}>Cancel</Button>
                                    <Button variant="contained" sx={btn} disabled={!handedTo.trim() || handover.isPending} onClick={() => handover.mutate()}>Confirm hand over</Button>
                                </Stack>
                            </Stack>
                        )}
                        {note && <Typography variant="body2" color="#B26A00">{note}</Typography>}
                    </Stack>
                    <Box sx={{ flex: 1, minWidth: 0, maxHeight: '70vh', overflow: 'auto', bgcolor: '#fff', borderRadius: 3, p: 2 }}>
                        <Box ref={sheet} sx={{ width: 720, mx: 'auto', bgcolor: '#fff', '& .report-footer': { display: 'none' } }}>
                            <Sheet order={order} />
                        </Box>
                    </Box>
                </Stack>
            </DialogContent>
            {/* Print copy sits directly under body, so only the report prints. */}
            {createPortal(<Box className="report-print"><Sheet order={order} /></Box>, document.body)}
            <GlobalStyles styles={{
                '.report-print': { display: 'none' },
                '.report-print .report-footer': { display: 'none' },
                '@media print': {
                    '@page': { size: 'A4', margin: '10mm' },
                    'body': { background: '#fff !important' },
                    'body > *:not(.report-print)': { display: 'none !important' },
                    '.report-print': { display: 'block' },
                },
            }} />
        </Dialog>
    );
}

export default function ReportUploadPage() {
    const [order, setOrder] = useState<LabOrder | null>(null);
    const [view, setView] = useState<'APPROVED' | 'RELEASED'>('APPROVED');
    const [done, setDone] = useState('');
    const orders = useQuery<LabOrder[]>({ queryKey: ['labOrders', 'upload', view], queryFn: () => labOrderService.getAll({ status: view }) });
    const rows = orders.data ?? [];

    return (
        <Page title="Print and Upload" subtitle="Click a patient to print, download or send the report" badge={`${rows.length} orders`}
            error={orders.isError ? message(orders.error, 'Could not load orders') : ''} done={done} onDone={() => setDone('')} actions={<ViewTabs value={view} onChange={setView} options={[['APPROVED', 'Approved'], ['RELEASED', 'Handed over']]} />}>
            <Grid key={view} rows={rows} loading={orders.isLoading} heads={orderHeads} words={orderWords}
                cells={(item) => orderCells(item, 'Print and Send', () => setOrder(item))} onRow={setOrder} onEnter={setOrder} />
            {order && <Share key={order.id} order={order} onClose={() => setOrder(null)} onHandedOver={setDone} />}
        </Page>
    );
}