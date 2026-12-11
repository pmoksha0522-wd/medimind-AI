
import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import Login from "./pages/Login";
import Signup from "./pages/signup";
import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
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
import DoctorDetails from "./pages/DoctorDetails";
import BrowseDoctors from "./pages/BrowseDoctors";
import AppointmentDashboard from "./pages/AppointmentDashboard";
import DoctorAppointmentDashboard from "./pages/DoctorAppointmentDashboard";

function ProtectedRoute() {
  const { user } = useAuth();
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

function AuthenticatedLayout() {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-area">
        <Topbar />
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/landing" element={<Landing />} />

      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <Login />}
      />

      <Route
        path="/signup"
        element={user ? <Navigate to="/" replace /> : <Signup />}
      />

      {/* Dashboard Route - Main entry point after login */}
      <Route
        path="/"
        element={user ? <AuthenticatedLayout /> : <Landing />}
      >
        {user && <Route index element={<Dashboard />} />}
      </Route>

      {/* Protected Routes with Sidebar Layout */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AuthenticatedLayout />}>
          <Route path="/appointments" element={<Appointments />} />
          <Route path="/appointment-dashboard" element={<AppointmentDashboard />} />
          <Route path="/doctor-dashboard" element={<DoctorAppointmentDashboard />} />
          <Route path="/consultation-services" element={<ConsultationServices />} />
          <Route path="/browse-doctors" element={<BrowseDoctors />} />
          <Route path="/book-appointment" element={<BookAppointment />} />
          <Route path="/doctor/:doctorId" element={<DoctorDetails />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/prediction" element={<Prediction />} />
          <Route path="/symptoms" element={<Symptoms />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/reminders" element={<Reminders />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/chatbot" element={<Chatbot />} />
          <Route path="/health-assistant" element={<HealthAssistant />} />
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
