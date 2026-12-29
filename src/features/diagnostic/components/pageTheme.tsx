// Shared Diagnostic page theme (same look as Patient Registration).
import type { ReactNode } from 'react';
import { Box, Grid, Paper, Stack, Typography } from '@mui/material';

export const COLORS = {
  primary: '#2F80FF',
  navy: '#17325C',
  background: '#F5F8FD',
  surface: '#FFFFFF',
  border: '#E6EDF6',
  text: '#405674',
  muted: '#788BA5',
};

export const inputSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
    '& fieldset': { borderColor: COLORS.border },
    '&:hover fieldset': { borderColor: COLORS.primary },
    '&.Mui-focused fieldset': { borderColor: COLORS.primary },
  },
  '& .MuiInputLabel-root.Mui-focused': { color: COLORS.primary },
};

// Navy header band shared by the Diagnostic pages.
export const navyBand = {
  bgcolor: '#17325C', borderRadius: '18px', px: { xs: 2, md: 3 }, py: 2.5,
  '& .MuiTypography-root': { color: '#fff' },
  '& > .MuiSvgIcon-root': { color: '#fff' },
  '& .MuiButton-outlined': { color: '#fff', borderColor: '#8FA5C6', bgcolor: 'transparent', borderRadius: '21px' },
  '& .MuiButton-contained': { color: '#17325C', bgcolor: '#fff', borderRadius: '21px', boxShadow: 'none' },
  '& .MuiChip-root': { color: '#fff', bgcolor: 'rgba(255,255,255,0.16)' },
  '& .MuiToggleButtonGroup-root': { bgcolor: '#fff' },
  '& .MuiToggleButton-root.Mui-selected, & .MuiToggleButton-root.Mui-selected:hover': { bgcolor: '#00897B !important' },
  '& .MuiTextField-root': { bgcolor: 'transparent' },
  '& .MuiOutlinedInput-root': { bgcolor: '#fff', borderRadius: '21px' },
  '& .MuiInputLabel-shrink': { color: '#fff', bgcolor: '#17325C', px: 0.75, borderRadius: 1 },
} as const;

export function PageHeader({ title, subtitle, badge }: { title: string; subtitle: string; badge: string }) {
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} gap={2} sx={{ ...navyBand, mb: 3 }}>
      <Box>
        <Typography fontSize={{ xs: 23, md: 27 }} fontWeight={800} color={COLORS.navy}>{title}</Typography>
        <Typography fontSize={13} color={COLORS.muted} mt={0.5}>{subtitle} · {badge}</Typography>
      </Box>
    </Stack>
  );
}

export function FormSection({ title, subtitle, icon, children }: { title: string; subtitle: string; icon: ReactNode; children: ReactNode }) {
  return (
    <Paper elevation={0} sx={{ p: { xs: 2, md: 2.5 }, mb: 2.5, border: `1px solid ${COLORS.border}`, borderRadius: 3, boxShadow: '0 5px 20px rgba(23, 50, 92, 0.045)', backgroundColor: COLORS.surface }}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2.5 }}>
        <Box sx={{ width: 42, height: 42, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 2, color: COLORS.primary, backgroundColor: '#EDF4FF' }}>{icon}</Box>
        <Box>
          <Typography variant="subtitle1" fontWeight={700} color={COLORS.navy}>{title}</Typography>
          <Typography variant="caption" color={COLORS.muted}>{subtitle}</Typography>
        </Box>
      </Stack>
      <Grid container spacing={2}>{children}</Grid>
    </Paper>
  );
}