import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Avatar,
  Stack,
  IconButton,
  Box,
} from '@mui/material'
import { Visibility } from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import UhidStatusChip from './UhidStatusChip'
import type { Uhid } from '../types/uhid.types'

interface UhidTableProps {
  patients: Uhid[]
}

export default function UhidTable({ patients }: UhidTableProps) {
  const navigate = useNavigate()

  return (
    <TableContainer
      component={Paper}
      elevation={0}
      sx={{ border: '1px solid #eef3f9', borderRadius: 2 }}
    >
      <Table>
        <TableHead>
          <TableRow sx={{ backgroundColor: '#f8fafd' }}>
            <TableCell sx={headCellSx}>Patient</TableCell>
            <TableCell sx={headCellSx}>UHID</TableCell>
            <TableCell sx={headCellSx}>Mobile</TableCell>
            <TableCell sx={headCellSx}>Gender</TableCell>
            <TableCell sx={headCellSx}>Status</TableCell>
            <TableCell sx={headCellSx}>Created</TableCell>
            <TableCell sx={headCellSx} align="right">
              Actions
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {patients.map((patient) => (
            <TableRow
              key={patient.id}
              hover
              sx={{
                '&:hover': { backgroundColor: '#f8fafd' },
                cursor: 'pointer',
              }}
              onClick={() => navigate(`/patients/${patient.id}`)}
            >
              <TableCell>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <Avatar
                    sx={{
                      width: 36,
                      height: 36,
                      bgcolor: '#eef5ff',
                      color: '#2f80ff',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                    }}
                  >
                    {patient.firstName[0]}
                    {patient.lastName?.[0] || ''}
                  </Avatar>
                  <Box>
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: 600, color: '#172b4d' }}
                    >
                      {patient.firstName} {patient.lastName || ''}
                    </Typography>
                    {patient.email && (
                      <Typography variant="caption" sx={{ color: '#6b7b92' }}>
                        {patient.email}
                      </Typography>
                    )}
                  </Box>
                </Stack>
              </TableCell>
              <TableCell>
                <Typography
                  variant="body2"
                  sx={{
                    fontFamily: 'monospace',
                    fontWeight: 600,
                    color: '#2f80ff',
                  }}
                >
                  {patient.uhidNumber}
                </Typography>
              </TableCell>
              <TableCell>
                <Typography variant="body2" sx={{ color: '#172b4d' }}>
                  {patient.mobile}
                </Typography>
              </TableCell>
              <TableCell>
                <Typography variant="body2" sx={{ color: '#6b7b92' }}>
                  {patient.gender}
                </Typography>
              </TableCell>
              <TableCell>
                <UhidStatusChip status={patient.status} />
              </TableCell>
              <TableCell>
                <Typography variant="caption" sx={{ color: '#6b7b92' }}>
                  {new Date(patient.createdAt).toLocaleDateString()}
                </Typography>
              </TableCell>
              <TableCell align="right">
                <IconButton
                  size="small"
                  onClick={(e) => {
                    e.stopPropagation()
                    navigate(`/patients/${patient.id}`)
                  }}
                  sx={{
                    color: '#6b7b92',
                    '&:hover': { color: '#2f80ff', bgcolor: '#eef5ff' },
                  }}
                >
                  <Visibility fontSize="small" />
                </IconButton>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

const headCellSx = {
  color: '#6b7b92',
  fontWeight: 700,
  fontSize: '0.7rem',
  letterSpacing: 0.5,
  textTransform: 'uppercase',
  borderBottom: '1px solid #eef3f9',
  py: 1.5,
}