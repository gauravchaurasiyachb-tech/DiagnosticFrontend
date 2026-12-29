import { Chip } from '@mui/material'
import {
  CheckCircle,
  HourglassEmpty,
  Cancel,
} from '@mui/icons-material'
import type { ReactElement } from 'react'
import type { UhidStatus } from '../types/uhid.types'

const statusStyles: Record<
  UhidStatus,
  { bg: string; color: string; icon: ReactElement; label: string }
> = {
  ACTIVE: {
    bg: '#eef5ff',
    color: '#2f80ff',
    icon: <CheckCircle sx={{ fontSize: 14 }} />,
    label: 'Active',
  },
  PENDING: {
    bg: '#fff7ed',
    color: '#f59e0b',
    icon: <HourglassEmpty sx={{ fontSize: 14 }} />,
    label: 'Pending',
  },
  DISCARDED: {
    bg: '#fef2f2',
    color: '#dc2626',
    icon: <Cancel sx={{ fontSize: 14 }} />,
    label: 'Discarded',
  },
}

export default function UhidStatusChip({ status }: { status: UhidStatus }) {
  const style = statusStyles[status] || statusStyles.PENDING

  return (
    <Chip
      icon={style.icon}
      label={style.label}
      size="small"
      sx={{
        bgcolor: style.bg,
        color: style.color,
        fontWeight: 600,
        fontSize: '0.7rem',
        borderRadius: 1.5,
        '& .MuiChip-icon': { color: style.color },
      }}
    />
  )
}