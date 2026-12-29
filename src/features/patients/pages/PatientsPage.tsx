import { useMemo, useState } from 'react'
import {
    Box,
    Card,
    CardContent,
    Typography,
    TextField,
    Button,
    InputAdornment,
    CircularProgress,
    Alert,
    Stack,
    Pagination,
} from '@mui/material'
import {
    Search,
    Refresh,
    PersonAdd,
    FilterList,
    AppRegistration,
} from '@mui/icons-material'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { uhidService } from '../services/uhidService'
import { useAppContextStore } from '../../context/store/appContextStore'
import { readApiError } from '../../../shared/services/apiError'
import UhidTable from '../components/UhidTable'
import type { Uhid } from '../types/uhid.types'

export default function PatientsPage() {
    const navigate = useNavigate()
    const selectedSite = useAppContextStore((state) => state.selectedSite)
    const siteId = selectedSite?.id || 'SITE01'
    const [search, setSearch] = useState('')
    const [debouncedSearch, setDebouncedSearch] = useState('')
    const [page, setPage] = useState(0)

    // Debounce search
    useMemo(() => {
        const t = setTimeout(() => setDebouncedSearch(search), 400)
        return () => clearTimeout(t)
    }, [search])

    const {
        data: response,
        isLoading,
        error,
        refetch,
    } = useQuery({
        queryKey: ['uhids', 'saved-api', siteId, debouncedSearch, page],
        queryFn: () => uhidService.searchFromApi({
            siteId,
            query: debouncedSearch,
            page,
            size: 20,
        }),
        enabled: Boolean(siteId),
        staleTime: 0,
        refetchOnMount: 'always',
    })

    const patients: Uhid[] = response?.content ?? []
    const totalPages = response?.totalPages ?? 0
    const totalElements = response?.totalElements ?? 0

    return (
         <Box sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
            {/* Header */}
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    mb: 3,
                    flexWrap: 'wrap',
                    gap: 2,
                }}
            >
                <Box>
                    <Typography variant="h5" fontWeight={700} sx={{ color: '#172b4d' }}>
                        Patients
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#6b7b92', mt: 0.5 }}>
                        Master registry of all registered UHIDs
                        {siteId ? ` at ${siteId}` : ''}.
                    </Typography>
                </Box>
                <Stack direction="row" spacing={1.5}>
                    <Button
                        variant="outlined"
                        startIcon={<Refresh />}
                        onClick={() => refetch()}
                        sx={{
                            textTransform: 'none',
                            borderRadius: 2,
                            borderColor: '#dbe5f0',
                            color: '#6b7b92',
                            '&:hover': { borderColor: '#2f80ff', color: '#2f80ff' },
                        }}
                    >
                        Refresh
                    </Button>
                    <Button
                        variant="contained"
                        startIcon={<PersonAdd />}
                        onClick={() => navigate('/patients/new')}
                        sx={{
                            textTransform: 'none',
                            borderRadius: 2,
                            fontWeight: 600,
                            background: 'linear-gradient(180deg, #4d95ff 0%, #2f80ff 100%)',
                            boxShadow: '0 8px 20px rgba(47,128,255,0.24)',
                            '&:hover': {
                                background: 'linear-gradient(180deg, #418cff 0%, #246fe7 100%)',
                            },
                        }}
                    >
                        Create UHID
                    </Button>
                    <Button
                        variant="outlined"
                        startIcon={<AppRegistration />}
                        onClick={() => navigate('/patients/registration')}
                        sx={{ textTransform: 'none', borderRadius: 2, fontWeight: 600 }}
                    >
                        Registration
                    </Button>
                </Stack>
            </Box>

            {/* Stats */}
            {/* <Grid container spacing={2.5} sx={{ mb: 3 }}>
                <PatientStatCards
                    total={stats.total}
                    active={stats.active}
                    pending={stats.pending}
                    discarded={stats.discarded}
                />
            </Grid> */}

            {/* Main Card */}
            <Card
                elevation={0}
                sx={{
                    borderRadius: 3,
                    border: '1px solid #e5edf7',
                    backgroundColor: '#ffffff',
                }}
            >
                <CardContent sx={{ p: 3 }}>
                    {/* Search */}
                    <Box sx={{ mb: 3 }}>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                            <FilterList sx={{ color: '#6b7b92', fontSize: 20 }} />
                            <Typography
                                variant="caption"
                                sx={{ color: '#6b7b92', fontWeight: 600, letterSpacing: 0.5 }}
                            >
                                SEARCH
                            </Typography>
                        </Stack>
                        <TextField
                            fullWidth
                            size="small"
                            placeholder="Search by UHID number, name, mobile..."
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value)
                                setPage(0)
                            }}
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <Search sx={{ color: '#6b7b92', fontSize: 20 }} />
                                    </InputAdornment>
                                ),
                            }}
                            sx={filterSx}
                        />
                    </Box>

                    {error && (
                        <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
                            {readApiError(error, 'Failed to load patients. Check the connection.')}
                        </Alert>
                    )}

                    {isLoading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                            <CircularProgress size={32} sx={{ color: '#2f80ff' }} />
                        </Box>
                    ) : patients.length === 0 ? (
                        <EmptyState onCreate={() => navigate('/patients/new')} />
                    ) : (
                        <>
                            <UhidTable patients={patients} />

                            {totalPages > 1 && (
                                <Box
                                    sx={{
                                        display: 'flex',
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        mt: 3,
                                        gap: 2,
                                    }}
                                >
                                    <Typography variant="caption" sx={{ color: '#6b7b92' }}>
                                        Page {page + 1} of {totalPages} ({totalElements} total)
                                    </Typography>
                                    <Pagination
                                        count={totalPages}
                                        page={page + 1}
                                        onChange={(_, p) => setPage(p - 1)}
                                        size="small"
                                        sx={{
                                            '& .MuiPaginationItem-root': {
                                                borderRadius: 1.5,
                                                '&.Mui-selected': {
                                                    background:
                                                        'linear-gradient(180deg, #4d95ff 0%, #2f80ff 100%)',
                                                    color: '#fff',
                                                },
                                            },
                                        }}
                                    />
                                </Box>
                            )}
                        </>
                    )}
                </CardContent>
            </Card>
        </Box>
    )
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
    return (
        <Box sx={{ textAlign: 'center', py: 6 }}>
            <Box
                sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 72,
                    height: 72,
                    borderRadius: '50%',
                    bgcolor: '#eef5ff',
                    color: '#2f80ff',
                    mb: 2,
                }}
            >
                <PersonAdd sx={{ fontSize: 36 }} />
            </Box>
            <Typography variant="h6" sx={{ color: '#172b4d', fontWeight: 600 }}>
                No patients yet
            </Typography>
            <Typography variant="body2" sx={{ color: '#6b7b92', mt: 1, mb: 3 }}>
                Create your first UHID to get started.
            </Typography>
            <Button
                variant="contained"
                startIcon={<PersonAdd />}
                onClick={onCreate}
                sx={{
                    textTransform: 'none',
                    borderRadius: 2,
                    fontWeight: 600,
                    background: 'linear-gradient(180deg, #4d95ff 0%, #2f80ff 100%)',
                    boxShadow: '0 8px 20px rgba(47,128,255,0.24)',
                }}
            >
                Create UHID
            </Button>
        </Box>
    )
}

const filterSx = {
    '& .MuiOutlinedInput-root': {
        borderRadius: 2,
        backgroundColor: '#ffffff',
        '& fieldset': { borderColor: '#dbe5f0' },
        '&:hover fieldset': { borderColor: '#9bbcf0' },
        '&.Mui-focused fieldset': {
            borderColor: '#2f80ff',
            borderWidth: 2,
        },
    },
    '& .MuiInputLabel-root.Mui-focused': { color: '#2f80ff' },
}
