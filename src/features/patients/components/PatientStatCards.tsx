import { Grid, Card, Typography } from '@mui/material'

interface StatCardProps {
  label: string
  value: number | string
  color: string
}

function StatCard({ label, value, color }: StatCardProps) {
  return (
    <Grid item xs={6} md={3}>
      <Card
        elevation={0}
        sx={{
          borderRadius: 3,
          border: '1px solid #e5edf7',
          backgroundColor: '#ffffff',
          p: 2,
        }}
      >
        <Typography
          variant="caption"
          sx={{ color: '#6b7b92', fontWeight: 600, letterSpacing: 0.5 }}
        >
          {label.toUpperCase()}
        </Typography>
        <Typography variant="h5" sx={{ color, fontWeight: 700, mt: 0.5 }}>
          {value}
        </Typography>
      </Card>
    </Grid>
  )
}

interface PatientStatCardsProps {
  total: number
  active: number
  pending: number
  discarded: number
}

export default function PatientStatCards({
  total,
  active,
  pending,
  discarded,
}: PatientStatCardsProps) {
  return (
    <>
      <StatCard label="Total UHIDs" value={total} color="#2f80ff" />
      <StatCard label="Active" value={active} color="#10b981" />
      <StatCard label="Pending" value={pending} color="#f59e0b" />
      <StatCard label="Discarded" value={discarded} color="#dc2626" />
    </>
  )
}