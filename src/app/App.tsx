import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from '@mui/material/styles'
import CssBaseline from '@mui/material/CssBaseline'

import Login from '../features/auth/pages/Login'
import Registration from '../features/auth/pages/Registration'
import ProtectedRoute from '../features/auth/routes/ProtectedRoute'
import SiteSelection from '../features/context/pages/SiteSelection'
import { useAppContextStore } from '../features/context/store/appContextStore'
import DashboardLayout from '../features/dashboard/layout/DashboardLayout'
import Dashboard from '../features/dashboard/pages/Dashboard'
import OpdDashboard from '../features/opd/pages/OpdDashboard'
import OpdProcessPage from '../features/opd/pages/OpdProcessPage'
import RegistrationHub from '../features/opd/pages/Registration/RegistrationHub'
import UhidRegistrationForm from '../features/opd/pages/Registration/UhidRegistrationForm'
import OpdRegistrationForm from '../features/opd/pages/Registration/OpdRegistrationForm'
import UpdateOpdDetail from '../features/opd/pages/Registration/UpdateOpdDetail'
import PatientFile from '../features/opd/pages/PatientFile/PatientFile'
import AppointmentBoard from '../features/opd/pages/Appointment/AppointmentBoard'
import AppointmentConfig from '../features/opd/pages/Appointment/AppointmentConfig'
import ConsultationHub from '../features/opd/pages/Consultation/ConsultationHub'
import ConsultationWorkspace from '../features/opd/pages/Consultation/ConsultationWorkspace'
import BillingHub from '../features/opd/pages/Billing/BillingHub'
import BillingWorkspace from '../features/opd/pages/Billing/BillingWorkspace'
import EstimatePage from '../features/opd/pages/Billing/EstimatePage'
import AdvancePage from '../features/opd/pages/Billing/AdvancePage'
import CertificateHub from '../features/opd/pages/Certificate/CertificateHub'
import CertificateWorkspace from '../features/opd/pages/Certificate/CertificateWorkspace'
import { useAuthStore } from '../features/auth/store/authStore'
import { appTheme } from './theme'
import PatientsPage from '../features/patients/pages/PatientsPage'
import CreateUhidPage from '../features/patients/pages/CreateUhidPage'
import PatientDetailPage from '../features/patients/pages/PatientDetailPage'
import PatientRegistrationPage from '../features/patients/pages/PatientRegistrationPage'
import DiagnosticPatientRegistry from '../features/diagnostic/pages/DiagnosticPatientRegistry';
import ReportUploadPage from '../features/diagnostic/pages/journey/ReportUploadPage'

// Diagnostic Module Imports
import DiagnosticReportsPage from '../features/diagnostic/pages/Reports/DiagnosticReportsPage'
import ConsumptionPage from '../features/diagnostic/pages/journey/ConsumptionPage'
import DiagnosticHome from '../features/diagnostic/pages/DiagnosticHome'
import ReportPrintPage from '../features/diagnostic/pages/journey/ReportPrintPage'
import {
} from '../features/diagnostic/pages/workbench/DiagnosticWorkPages'
import {
  HandoverPage,
  MachineAcceptPage,
  ManualSheetPage,
  RadiologyFlowPage,
  ReceiveInLabPage,
  SampleNumberPage,
} from '../features/diagnostic/pages/journey/JourneyPages'
import {
  PatientRegistration as DiagnosticPatientRegistration,
  LabOrderRegistration,
  SampleCollection,
  ResultEntry,
  ApprovalQueue,
  TestMaster,
  SubTestMasterPage,
  DiagnosticBillingPage,
  PackagePanelPage,
} from '../features/diagnostic/pages'


const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000,
    },
  },
})

function AppEntryRedirect() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const { selectedSite, financialYear } = useAppContextStore((state) => ({
    selectedSite: state.selectedSite,
    financialYear: state.financialYear,
  }))

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (!selectedSite || !financialYear) {
    return <Navigate to="/context-selection" replace />
  }

  return <Navigate to="/dashboard" replace />
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={appTheme}>
        <CssBaseline />
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/registration" element={<Registration />} />
            <Route path="/" element={<AppEntryRedirect />} />

            <Route
              path="/patients"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="Patients">
                    <PatientsPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/patients/new"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="Create UHID">
                    <CreateUhidPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/patients/registration"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="Patient Registration">
                    <PatientRegistrationPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/patients/:id"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="Patient Details">
                    <PatientDetailPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/context-selection"
              element={
                <ProtectedRoute>
                  <SiteSelection />
                </ProtectedRoute>
              }
            />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout>
                    <Dashboard />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opd"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="OPD Management" sidebarVariant="opd">
                    <OpdDashboard />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opd/registration"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="OPD Management" sidebarVariant="opd">
                    <RegistrationHub />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opd/registration/new"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="OPD Management" sidebarVariant="opd">
                    <OpdRegistrationForm />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opd/registration/uhid"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="OPD Management" sidebarVariant="opd">
                    <UhidRegistrationForm />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opd/registration/uhid/:uhidId"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="OPD Management" sidebarVariant="opd">
                    <UhidRegistrationForm />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opd/registration/:registrationId/edit"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="OPD Management" sidebarVariant="opd">
                    <UpdateOpdDetail />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opd/patient-file"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="OPD Management" sidebarVariant="opd">
                    <PatientFile />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opd/patient-file/:uhidId"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="OPD Management" sidebarVariant="opd">
                    <PatientFile />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opd/appointments"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="OPD Management" sidebarVariant="opd">
                    <AppointmentBoard />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opd/appointments/config"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="OPD Management" sidebarVariant="opd">
                    <AppointmentConfig />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opd/consultation"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="OPD Management" sidebarVariant="opd">
                    <ConsultationHub />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opd/consultation/:opdRegistrationId"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="OPD Management" sidebarVariant="opd">
                    <ConsultationWorkspace />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opd/billing"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="OPD Management" sidebarVariant="opd">
                    <BillingHub />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opd/billing/estimate/:uhidId"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="OPD Management" sidebarVariant="opd">
                    <EstimatePage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opd/billing/advance/:uhidId"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="OPD Management" sidebarVariant="opd">
                    <AdvancePage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opd/billing/:opdRegistrationId"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="OPD Management" sidebarVariant="opd">
                    <BillingWorkspace />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opd/certificates"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="OPD Management" sidebarVariant="opd">
                    <CertificateHub />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opd/certificates/:opdRegistrationId"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="OPD Management" sidebarVariant="opd">
                    <CertificateWorkspace />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/opd/:step"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="OPD Management" sidebarVariant="opd">
                    <OpdProcessPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route path="/lab/*" element={<Navigate to="/diagnostic" replace />} />

            <Route
              path="/diagnostic"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic">
                    <DiagnosticHome />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/diagnostic/patients"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout
                    title="Patient Registry"
                    sidebarVariant="diagnostic"
                  >
                    <DiagnosticPatientRegistry />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/diagnostic/patient-registration"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic">
                    <DiagnosticPatientRegistration />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/diagnostic/lab-order"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic">
                    <LabOrderRegistration />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/diagnostic/sample-collection"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic">
                    <SampleCollection />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/diagnostic/result-entry"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic">
                    <ResultEntry />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/diagnostic/approval-queue"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic">
                    <ApprovalQueue />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route path="/diagnostic/receive-in-lab" element={<ProtectedRoute requireContext><DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic"><ReceiveInLabPage /></DashboardLayout></ProtectedRoute>} />
            <Route path="/diagnostic/sample-group" element={<ProtectedRoute requireContext><DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic"><SampleNumberPage /></DashboardLayout></ProtectedRoute>} />
            <Route path="/diagnostic/manual-results" element={<ProtectedRoute requireContext><DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic"><ManualSheetPage /></DashboardLayout></ProtectedRoute>} />
            <Route path="/diagnostic/machine" element={<ProtectedRoute requireContext><DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic"><MachineAcceptPage /></DashboardLayout></ProtectedRoute>} />
            <Route path="/diagnostic/report-print" element={<ProtectedRoute requireContext><DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic"><ReportPrintPage /></DashboardLayout></ProtectedRoute>} />
            <Route path="/diagnostic/dispatch" element={<ProtectedRoute requireContext><DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic"><HandoverPage /></DashboardLayout></ProtectedRoute>} />
            <Route path="/diagnostic/report-upload" element={<ProtectedRoute requireContext><DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic"><ReportUploadPage /></DashboardLayout></ProtectedRoute>} />
            <Route path="/diagnostic/radiology" element={<ProtectedRoute requireContext><DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic"><RadiologyFlowPage /></DashboardLayout></ProtectedRoute>} />
            <Route path="/diagnostic/consumption" element={<ProtectedRoute requireContext><DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic"><ConsumptionPage /></DashboardLayout></ProtectedRoute>} />
            <Route path="/diagnostic/reports" element={<ProtectedRoute requireContext><DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic"><DiagnosticReportsPage /></DashboardLayout></ProtectedRoute>} />
            <Route path="/diagnostic/sub-tests" element={<ProtectedRoute requireContext><DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic"><SubTestMasterPage /></DashboardLayout></ProtectedRoute>} />
            <Route
              path="/diagnostic/billing"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic">
                    <DiagnosticBillingPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/diagnostic/packages"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic">
                    <PackagePanelPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/diagnostic/test-master"
              element={
                <ProtectedRoute requireContext>
                  <DashboardLayout title="Diagnostic Management" sidebarVariant="diagnostic">
                    <TestMaster />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route path="/diagnostic/*" element={<Navigate to="/diagnostic" replace />} />
            <Route path="*" element={<AppEntryRedirect />} />
          </Routes>
        </Router>
      </ThemeProvider>
    </QueryClientProvider>
  )
}

export default App
