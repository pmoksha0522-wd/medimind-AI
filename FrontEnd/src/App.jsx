
import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Navigation from "./components/Navigation";
import Login from "./pages/Login";
import Signup from "./pages/signup";
import Verification from "./pages/Verification";
import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
import PatientDashboard from "./pages/PatientDashboard";
import Appointments from "./pages/Appointments";
import Profile from "./pages/Profile";
import Prediction from "./pages/Prediction";
import Symptoms from "./pages/Symptoms";
import Reports from "./pages/Reports";
import Reminders from "./pages/Reminders";
import Analytics from "./pages/Analytics";
import Notifications from "./pages/Notifications";
import Chatbot from "./pages/Chatbot";
import AIHealthAssistant from "./pages/AIHealthAssistant";
import HealthAssistant from "./pages/HealthAssistant";
import ConsultationServices from "./pages/ConsultationServices";
import BookAppointment from "./pages/BookAppointment";
import PatientQuestionnaire from "./pages/PatientQuestionnaire";
import DoctorDetails from "./pages/DoctorDetails";
import BrowseDoctors from "./pages/BrowseDoctors";
<<<<<<< HEAD
=======
import AppointmentDashboard from "./pages/AppointmentDashboard";
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
import DoctorAppointmentDashboard from "./pages/DoctorAppointmentDashboard";
import DoctorLayout from "./pages/DoctorLayout";
import DoctorDashboard from "./pages/DoctorDashboard";
import DoctorProfile from "./pages/DoctorProfile";
import DoctorAppointmentsEnhanced from "./pages/DoctorAppointmentsEnhanced";
import DoctorPatients from "./pages/DoctorPatients";
import DoctorMedicalReports from "./pages/DoctorMedicalReports";
import AdminLayout from "./pages/AdminLayout";
import AdminDashboard from "./pages/AdminDashboard";

function ProtectedRoute({ allowedRoles = null }) {
  const { user } = useAuth();
<<<<<<< HEAD
  const role = user?.role ?? null;
  
  if (!user || typeof user !== "object") {
    return <Navigate to="/login" replace />;
  }
  
  if (allowedRoles && !allowedRoles.includes(role)) {
=======
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  if (allowedRoles && !allowedRoles.includes(user.role)) {
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    return <Navigate to="/" replace />;
  }
  
  return <Outlet />;
}

function AuthenticatedLayout() {
  return (
    <div className="app-layout-with-nav">
      <Navigation />
      <main className="page-content-with-nav">
        <Outlet />
      </main>
    </div>
  );
}

function AppRoutes() {
  const { user } = useAuth();
<<<<<<< HEAD
  const role = user?.role ?? null;
  const isAuthenticated = Boolean(user && typeof user === "object" && role);
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7

  return (
    <Routes>
      <Route path="/landing" element={<Landing />} />

      <Route
        path="/login"
<<<<<<< HEAD
        element={isAuthenticated ? <Navigate to="/" replace /> : <Login />}
=======
        element={user ? <Navigate to="/" replace /> : <Login />}
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
      />

      <Route
        path="/verify"
        element={<Verification />}
      />

      <Route
        path="/signup"
<<<<<<< HEAD
        element={isAuthenticated ? <Navigate to="/" replace /> : <Signup />}
=======
        element={user ? <Navigate to="/" replace /> : <Signup />}
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
      />

      {/* Dashboard Route - Main entry point after login */}
      <Route
        path="/"
<<<<<<< HEAD
        element={isAuthenticated ? <AuthenticatedLayout /> : <Landing />}
      >
        {isAuthenticated && (
          <Route index element={
            role === "patient" ? <PatientDashboard /> :
            role === "doctor" ? <Navigate to="/doctor-dashboard" replace /> :
            role === "admin" ? <Navigate to="/admin-dashboard" replace /> :
=======
        element={user ? <AuthenticatedLayout /> : <Landing />}
      >
        {user && (
          <Route index element={
            user.role === "patient" ? <PatientDashboard /> :
            user.role === "doctor" ? <Navigate to="/doctor-dashboard" replace /> :
            user.role === "admin" ? <Navigate to="/admin-dashboard" replace /> :
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
            <Dashboard />
          } />
        )}
      </Route>

      {/* Protected Routes - All authenticated users */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AuthenticatedLayout />}>
          {/* Patient Routes */}
          <Route element={<ProtectedRoute allowedRoles={["patient", "admin"]} />}>
            <Route path="/prediction" element={<Prediction />} />
            <Route path="/symptoms" element={<Symptoms />} />
            <Route path="/browse-doctors" element={<BrowseDoctors />} />
            <Route path="/consultation-services" element={<ConsultationServices />} />
            <Route path="/book-appointment" element={<BookAppointment />} />
            <Route path="/questionnaire/:appointmentId" element={<PatientQuestionnaire />} />
<<<<<<< HEAD
=======
            <Route path="/appointment-dashboard" element={<AppointmentDashboard />} />
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
            <Route path="/analytics" element={<Analytics />} />
          </Route>

          {/* Doctor Routes */}
          <Route element={<ProtectedRoute allowedRoles={["doctor", "admin"]} />}>
            <Route element={<DoctorLayout />}>
              <Route path="/doctor-dashboard" element={<DoctorDashboard />} />
              <Route path="/doctor-appointments" element={<DoctorAppointmentsEnhanced />} />
              <Route path="/doctor-patients" element={<DoctorPatients />} />
              <Route path="/doctor-medical-reports" element={<DoctorMedicalReports />} />
              <Route path="/doctor-prescriptions" element={<Dashboard />} />
              <Route path="/doctor-schedule" element={<Dashboard />} />
              <Route path="/doctor-health-analysis" element={<Dashboard />} />
              <Route path="/doctor-notifications" element={<Notifications />} />
              <Route path="/doctor-profile" element={<DoctorProfile />} />
            </Route>
          </Route>

          {/* Admin Routes */}
          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin-dashboard" element={<AdminDashboard />} />
              <Route path="/admin/patients" element={<Dashboard />} />
              <Route path="/admin/doctors" element={<Dashboard />} />
              <Route path="/admin/appointments" element={<Dashboard />} />
              <Route path="/admin/users" element={<Dashboard />} />
              <Route path="/admin/approvals" element={<Dashboard />} />
              <Route path="/admin/reports" element={<Dashboard />} />
              <Route path="/admin/settings" element={<Dashboard />} />
              <Route path="/admin/logs" element={<Dashboard />} />
            </Route>
          </Route>

          {/* Common Routes for All Roles */}
          <Route path="/appointments" element={<Appointments />} />
          <Route path="/doctor/:doctorId" element={<DoctorDetails />} />
<<<<<<< HEAD
          <Route path="/profile" element={role === "doctor" ? <DoctorProfile /> : <Profile />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/reminders" element={<Reminders />} />
          <Route path="/notifications" element={role === "patient" ? <Navigate to="/" replace /> : <Notifications />} />
=======
          <Route path="/profile" element={user?.role === "doctor" ? <DoctorProfile /> : <Profile />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/reminders" element={<Reminders />} />
          <Route path="/notifications" element={user?.role === "patient" ? <Navigate to="/" replace /> : <Notifications />} />
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
          <Route path="/chatbot" element={<Chatbot />} />
          <Route path="/health-assistant" element={<HealthAssistant />} />
          <Route path="/settings" element={<Profile />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
