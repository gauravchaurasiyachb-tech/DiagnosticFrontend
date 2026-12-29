import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  Grid,
  InputAdornment,
  Stack,
  TextField,
  Typography,
  CircularProgress,
} from '@mui/material';
import PersonAddAlt1RoundedIcon from '@mui/icons-material/PersonAddAlt1Rounded';
import BadgeRoundedIcon from '@mui/icons-material/BadgeRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { useAppContextStore } from '../../../context/store/appContextStore';
import { useUhidSearch } from '../../hooks/useUhid';
import PatientIdentityCard from './components/PatientIdentityCard';

const quickActions = [
  {
    title: 'New OPD Registration',
    description: 'Register an existing or new patient for a consultation visit.',
    icon: PersonAddAlt1RoundedIcon,
    color: '#2f80ff',
    path: '/opd/registration/new',
  },
  {
    title: 'New UHID',
    description: "Create a patient's permanent identity record.",
    icon: BadgeRoundedIcon,
    color: '#16a34a',
    path: '/opd/registration/uhid',
  },
];

export default function RegistrationHub() {
  const navigate = useNavigate();
  const selectedSite = useAppContextStore((state) => state.selectedSite);
  const [query, setQuery] = useState('');
  const { data, isFetching } = useUhidSearch(selectedSite?.id ?? '', query);

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        Patient Registration
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Register a patient for an OPD visit, create a new identity record, or search for an existing patient.
      </Typography>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        {quickActions.map((action) => (
          <Grid item xs={12} sm={6} key={action.title}>
            <Card sx={{ borderRadius: 3, height: '100%' }}>
              <CardActionArea onClick={() => navigate(action.path)} sx={{ height: '100%', p: 1 }}>
                <CardContent>
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Box
                      sx={{
                        width: 56,
                        height: 56,
                        borderRadius: 2,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: `${action.color}1a`,
                        color: action.color,
                      }}
                    >
                      <action.icon sx={{ fontSize: 28 }} />
                    </Box>
                    <Box>
                      <Typography variant="h6" fontWeight={700}>
                        {action.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {action.description}
                      </Typography>
                    </Box>
                  </Stack>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Typography variant="h6" fontWeight={700} gutterBottom>
        Search Existing Patient
      </Typography>
      <TextField
        fullWidth
        placeholder="Search by name, mobile number, or UHID"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        sx={{ mb: 2, maxWidth: 480 }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchRoundedIcon />
            </InputAdornment>
          ),
        }}
      />

      {!selectedSite && (
        <Typography variant="body2" color="text.secondary">
          Select a site to search for patients.
        </Typography>
      )}

      {isFetching && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
          <CircularProgress size={24} />
        </Box>
      )}

      <Stack spacing={1.5}>
        {data?.content.map((patient) => (
          <PatientIdentityCard
            key={patient.id}
            patient={patient}
            onClick={() => navigate(`/opd/registration/uhid/${patient.id}`)}
          />
        ))}
      </Stack>

      {query.length >= 2 && !isFetching && data?.content.length === 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          No matching patients found.
        </Typography>
      )}
    </Box>
  );
}
