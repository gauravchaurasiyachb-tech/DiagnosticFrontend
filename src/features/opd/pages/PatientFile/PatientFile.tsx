import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import FolderSharedRoundedIcon from '@mui/icons-material/FolderSharedRounded';
import { useAppContextStore } from '../../../context/store/appContextStore';
import { useUhidSearch } from '../../hooks/useUhid';
import { usePatientFile } from '../../hooks/usePatientFile';
import PatientIdentityCard from '../Registration/components/PatientIdentityCard';

const placeholderTabs = [
  'IPD',
  'Operations',
  'Services',
  'Receipts',
  'Diagnostics',
  'Certificates',
  'Diary',
  'Bills',
  'Routine Checkup',
];

export default function PatientFile() {
  const { uhidId } = useParams();
  const navigate = useNavigate();
  const selectedSite = useAppContextStore((state) => state.selectedSite);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState(0);

  const resolvedUhidId = uhidId ? Number(uhidId) : undefined;
  const { data: searchResults, isFetching: isSearching } = useUhidSearch(selectedSite?.id ?? '', searchQuery);
  const { data: patientFile, isLoading, isError, error } = usePatientFile(resolvedUhidId);

  if (!resolvedUhidId) {
    return (
      <Box sx={{ p: 3 }}>
        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1 }}>
          <FolderSharedRoundedIcon sx={{ color: '#2f80ff' }} />
          <Typography variant="h4" fontWeight={700}>
            Patient File
          </Typography>
        </Stack>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          Search for a patient to view their identity and visit history.
        </Typography>
        <TextField
          fullWidth
          placeholder="Search by name, mobile, or UHID"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          sx={{ mb: 2, maxWidth: 480 }}
        />
        {isSearching && <CircularProgress size={20} />}
        <Stack spacing={1.5}>
          {searchResults?.content.map((patient) => (
            <PatientIdentityCard key={patient.id} patient={patient} onClick={() => navigate(`/opd/patient-file/${patient.id}`)} />
          ))}
        </Stack>
      </Box>
    );
  }

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (isError || !patientFile) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">
          {(error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
            'Patient File is only available for approved, non-cancelled patients.'}
        </Alert>
      </Box>
    );
  }

  const { identity, opdVisits } = patientFile;

  return (
    <Box sx={{ p: 3 }}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
        <FolderSharedRoundedIcon sx={{ color: '#2f80ff' }} />
        <Typography variant="h4" fontWeight={700}>
          Patient File
        </Typography>
      </Stack>

      <PatientIdentityCard patient={identity} />

      <Box sx={{ mt: 3 }}>
        <Tabs
          value={activeTab}
          onChange={(_event, value) => setActiveTab(value)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab label="OPD Visit History" />
          {placeholderTabs.map((tab) => (
            <Tab key={tab} label={tab} disabled icon={<Chip size="small" label="Soon" sx={{ height: 18 }} />} iconPosition="end" />
          ))}
        </Tabs>

        {activeTab === 0 && (
          <TableContainer component={Paper} variant="outlined" sx={{ mt: 2, borderRadius: 2 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Registration No.</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell>Consultant</TableCell>
                  <TableCell>Referred By</TableCell>
                  <TableCell align="right">Net Amount</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {opdVisits.map((visit) => (
                  <TableRow key={visit.id} hover>
                    <TableCell>{visit.registrationNumber}</TableCell>
                    <TableCell>{new Date(visit.registrationDateTime).toLocaleDateString()}</TableCell>
                    <TableCell>{visit.registrationCategory}</TableCell>
                    <TableCell>{visit.consultantName || '—'}</TableCell>
                    <TableCell>{visit.referredBy}</TableCell>
                    <TableCell align="right">{visit.netAmount?.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
                {opdVisits.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center">
                      <Typography variant="body2" color="text.secondary">No OPD visits recorded yet</Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {activeTab > 0 && (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Tooltip title="This tab will be available once the corresponding module is built">
              <Typography variant="body2" color="text.secondary">
                {placeholderTabs[activeTab - 1]} history is coming in a later phase.
              </Typography>
            </Tooltip>
          </Box>
        )}
      </Box>
    </Box>
  );
}
