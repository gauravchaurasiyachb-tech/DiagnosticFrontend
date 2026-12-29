import { useState } from 'react'
import axios from 'axios'
import { useNavigate, Link } from 'react-router-dom'
import {
  Box,
  Button,
  Container,
  TextField,
  Typography,
  InputAdornment,
  IconButton,
  Alert,
  Grid,
  Card,
  CardContent,
  MenuItem,
  Stack,
} from '@mui/material'
import {
  Visibility,
  VisibilityOff,
  Email,
  Lock,
  Person,
  Phone,
  LocalHospital,
  BusinessCenter,
  CalendarMonth,
} from '@mui/icons-material'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { authService } from '../services/authService'
import { useAuthStore } from '../store/authStore'

const registrationSchema = z
  .object({
    firstName: z.string().min(2, 'First name must be at least 2 characters'),
    lastName: z.string().min(2, 'Last name must be at least 2 characters'),
    email: z.string().email('Invalid email address').min(1, 'Email is required'),
    phone: z.string().min(10, 'Phone number must be at least 10 digits'),
    role: z.enum(['PATIENT', 'DOCTOR', 'ADMIN', 'STAFF'], {
      errorMap: () => ({ message: 'Please select a role' }),
    }),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        'Password must contain at least one uppercase, one lowercase, and one number'
      ),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  })

type RegistrationFormData = z.infer<typeof registrationSchema>

export default function Registration() {
  const navigate = useNavigate()
  const setAuth = useAuthStore((state) => state.setAuth)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegistrationFormData>({
    resolver: zodResolver(registrationSchema),
  })

  const onSubmit = async (data: RegistrationFormData) => {
    console.log('🟢 [1] onSubmit called')
    console.log('🟢 [2] Form data:', data)
    setError(null)
    setSuccess(false)
    setLoading(true)

    try {
      const response = await authService.register({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
        role: data.role,
        password: data.password,
      })

      if (response.success && response.data) {
        setSuccess(true)
        setAuth(response.data.user, response.data.token)
        localStorage.setItem('token', response.data.token)
        localStorage.setItem('user', JSON.stringify(response.data.user))
        setTimeout(() => navigate('/context-selection'), 1500)
      } else {
        throw new Error(response.message || 'Registration failed')
      }
    } catch (err: unknown) {
      if (axios.isAxiosError<{ message?: string }>(err)) {
        setError(
          err.response?.data?.message ||
          err.message ||
          'An error occurred during registration'
        )
      } else if (err instanceof Error) {
        setError(err.message)
      } else {
        setError('An error occurred during registration')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background:
          'radial-gradient(circle at top left, rgba(255,255,255,0.98), rgba(241,246,252,0.96) 42%, rgba(233,241,250,1) 100%)',
        padding: 2,
        py: 4,
      }}
    >
      <Container maxWidth="lg">
        <Grid container spacing={4} alignItems="stretch">
          {/* Left — branding panel (dashboard theme) */}
          <Grid item xs={12} md={5}>
            <Card
              elevation={0}
              sx={{
                height: '100%',
                borderRadius: 4,
                background:
                  'linear-gradient(180deg, rgba(16,41,75,0.98) 0%, rgba(13,36,66,0.97) 56%, rgba(45,126,247,0.94) 100%)',
                color: '#fff',
                boxShadow: '0 24px 54px rgba(7, 20, 44, 0.2)',
              }}
            >
              <CardContent sx={{ p: { xs: 3, md: 5 } }}>
                <Box
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 72,
                    height: 72,
                    borderRadius: '24px',
                    bgcolor: 'rgba(255,255,255,0.12)',
                    boxShadow: '0 14px 28px rgba(10, 23, 43, 0.22)',
                    color: 'white',
                    mb: 3,
                  }}
                >
                  <LocalHospital sx={{ fontSize: 40 }} />
                </Box>

                <Typography variant="h4" fontWeight={700} sx={{ mb: 2 }}>
                  Join Arogya HMS
                </Typography>
                <Typography
                  sx={{ color: 'rgba(255,255,255,0.8)', lineHeight: 1.8, mb: 4 }}
                >
                  Create your account to access the hospital management platform.
                  Role-based access with multi-site and financial-year context.
                </Typography>

                <Stack spacing={2.5}>
                  <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                    <Box
                      sx={{
                        width: 44,
                        height: 44,
                        borderRadius: 2,
                        display: 'grid',
                        placeItems: 'center',
                        bgcolor: 'rgba(255,255,255,0.08)',
                        color: '#8ec1ff',
                        flexShrink: 0,
                      }}
                    >
                      <BusinessCenter />
                    </Box>
                    <Box>
                      <Typography fontWeight={600}>Multi-site ready</Typography>
                      <Typography sx={{ color: 'rgba(255,255,255,0.72)' }}>
                        Manage multiple branches under one login.
                      </Typography>
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                    <Box
                      sx={{
                        width: 44,
                        height: 44,
                        borderRadius: 2,
                        display: 'grid',
                        placeItems: 'center',
                        bgcolor: 'rgba(255,255,255,0.08)',
                        color: '#8ec1ff',
                        flexShrink: 0,
                      }}
                    >
                      <CalendarMonth />
                    </Box>
                    <Box>
                      <Typography fontWeight={600}>Role based access</Typography>
                      <Typography sx={{ color: 'rgba(255,255,255,0.72)' }}>
                        Patient, Doctor, Staff, Admin — each with own dashboard.
                      </Typography>
                    </Box>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          {/* Right — registration form */}
          <Grid item xs={12} md={7}>
            <Card
              elevation={0}
              sx={{
                borderRadius: 4,
                boxShadow: '0 22px 50px rgba(15, 23, 42, 0.1)',
                border: '1px solid #e5edf7',
                backgroundColor: 'rgba(255,255,255,0.94)',
                backdropFilter: 'blur(10px)',
              }}
            >
              <CardContent sx={{ p: { xs: 3, md: 5 } }}>
                <Box sx={{ mb: 4 }}>
                  <Typography
                    variant="h4"
                    component="h1"
                    fontWeight={700}
                    gutterBottom
                    sx={{ color: '#172b4d' }}
                  >
                    Create Account
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 1, color: '#6b7b92' }}>
                    Fill in your details to get started.
                  </Typography>
                </Box>

                {success && (
                  <Alert severity="success" sx={{ mb: 3, borderRadius: 2 }}>
                    Registration successful! Redirecting...
                  </Alert>
                )}

                {error && (
                  <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
                    {error}
                  </Alert>
                )}

                <form onSubmit={handleSubmit(onSubmit, (validationErrors) => {
                  console.log('🟡 [VALIDATION FAILED]', validationErrors)
                })}>
                  <Grid container spacing={2.5}>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="First Name"
                        placeholder="John"
                        {...register('firstName')}
                        error={!!errors.firstName}
                        helperText={errors.firstName?.message}
                        variant="outlined"
                        sx={fieldSx}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Person sx={{ color: '#6b7b92' }} />
                            </InputAdornment>
                          ),
                        }}
                      />
                    </Grid>

                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Last Name"
                        placeholder="Doe"
                        {...register('lastName')}
                        error={!!errors.lastName}
                        helperText={errors.lastName?.message}
                        variant="outlined"
                        sx={fieldSx}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Person sx={{ color: '#6b7b92' }} />
                            </InputAdornment>
                          ),
                        }}
                      />
                    </Grid>

                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Email Address"
                        type="email"
                        placeholder="john@arogya.com"
                        {...register('email')}
                        error={!!errors.email}
                        helperText={errors.email?.message}
                        variant="outlined"
                        sx={fieldSx}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Email sx={{ color: '#6b7b92' }} />
                            </InputAdornment>
                          ),
                        }}
                      />
                    </Grid>

                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Phone Number"
                        type="tel"
                        placeholder="9876543210"
                        {...register('phone')}
                        inputProps={{ maxLength: 10, inputMode: 'numeric' }}
                        error={!!errors.phone}
                        helperText={errors.phone?.message}
                        variant="outlined"
                        sx={fieldSx}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Phone sx={{ color: '#6b7b92' }} />
                            </InputAdornment>
                          ),
                        }}
                      />
                    </Grid>

                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        select
                        label="Role"
                        {...register('role')}
                        error={!!errors.role}
                        helperText={errors.role?.message}
                        variant="outlined"
                        defaultValue=""
                        sx={fieldSx}
                      >
                        <MenuItem value="PATIENT">Patient</MenuItem>
                        <MenuItem value="DOCTOR">Doctor</MenuItem>
                        <MenuItem value="STAFF">Staff</MenuItem>
                        <MenuItem value="ADMIN">Admin</MenuItem>
                      </TextField>
                    </Grid>

                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Min. 8 characters"
                        {...register('password')}
                        error={!!errors.password}
                        helperText={errors.password?.message}
                        variant="outlined"
                        sx={fieldSx}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Lock sx={{ color: '#6b7b92' }} />
                            </InputAdornment>
                          ),
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton
                                onClick={() => setShowPassword(!showPassword)}
                                edge="end"
                                sx={{ color: '#6b7b92' }}
                              >
                                {showPassword ? <VisibilityOff /> : <Visibility />}
                              </IconButton>
                            </InputAdornment>
                          ),
                        }}
                      />
                    </Grid>

                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Confirm Password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        placeholder="Re-enter password"
                        {...register('confirmPassword')}
                        error={!!errors.confirmPassword}
                        helperText={errors.confirmPassword?.message}
                        variant="outlined"
                        sx={fieldSx}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Lock sx={{ color: '#6b7b92' }} />
                            </InputAdornment>
                          ),
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton
                                onClick={() =>
                                  setShowConfirmPassword(!showConfirmPassword)
                                }
                                edge="end"
                                sx={{ color: '#6b7b92' }}
                              >
                                {showConfirmPassword ? (
                                  <VisibilityOff />
                                ) : (
                                  <Visibility />
                                )}
                              </IconButton>
                            </InputAdornment>
                          ),
                        }}
                      />
                    </Grid>

                    <Grid item xs={12} sx={{ mt: 1 }}>
                      <Button
                        type="submit"
                        fullWidth
                        variant="contained"
                        size="large"
                        disabled={loading}
                        sx={{
                          py: 1.5,
                          fontSize: '1rem',
                          fontWeight: 700,
                          textTransform: 'none',
                          borderRadius: 2.5,
                          background:
                            'linear-gradient(180deg, #4d95ff 0%, #2f80ff 100%)',
                          boxShadow: '0 14px 28px rgba(47,128,255,0.24)',
                          '&:hover': {
                            background:
                              'linear-gradient(180deg, #418cff 0%, #246fe7 100%)',
                            boxShadow: '0 16px 30px rgba(47,128,255,0.28)',
                          },
                        }}
                      >
                        {loading ? 'Creating Account...' : 'Create Account'}
                      </Button>
                    </Grid>
                  </Grid>
                </form>

                <Box sx={{ mt: 3, textAlign: 'center' }}>
                  <Typography variant="body2" sx={{ color: '#6b7b92' }}>
                    Already have an account?{' '}
                    <Link
                      to="/login"
                      style={{
                        textDecoration: 'none',
                        fontWeight: 600,
                        color: '#2f80ff',
                      }}
                    >
                      Sign in
                    </Link>
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Container>
    </Box>
  )
}

// Reusable input style matching dashboard theme
const fieldSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: 2.5,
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