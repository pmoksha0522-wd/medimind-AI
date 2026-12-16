import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import axios from "axios";
import {
  Heart, Activity, Calendar, FileText, Pill, TrendingUp,
  Loader2, AlertCircle, Plus
} from "lucide-react";
import { Link } from "react-router-dom";
import StatCard from "../components/StatCard";
import "../styles/dashboard-patient.css";

const API_URL = "http://localhost:5000/api";

export default function PatientDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalAppointments: 0,
    upcomingAppointments: 0,
    completedAppointments: 0,
    pendingAppointments: 0,
    totalSymptomRecords: 0,
    totalMedicalReports: 0,
    totalReminders: 0
  });
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };

      // Fetch appointments
      const appointmentsRes = await axios.get(`${API_URL}/appointments/my-appointments`, { headers });
      const appointments = appointmentsRes.data.appointments || [];

      // Calculate appointment stats
      const now = new Date();
      const upcoming = appointments.filter(a => new Date(a.appointmentDate) > now);
      const completed = appointments.filter(a => a.status === "completed");
      const pending = appointments.filter(a => a.status === "pending");

      // Fetch symptoms
      const symptomsRes = await axios.get(`${API_URL}/symptoms`, { headers });
      const symptoms = symptomsRes.data.symptoms || [];

      // Fetch reports (if endpoint exists)
      let reports = [];
      try {
        const reportsRes = await axios.get(`${API_URL}/reports`, { headers });
        reports = reportsRes.data.reports || [];
      } catch (e) {
        console.log("Reports endpoint not available");
      }

      setStats({
        totalAppointments: appointments.length,
        upcomingAppointments: upcoming.length,
        completedAppointments: completed.length,
        pendingAppointments: pending.length,
        totalSymptomRecords: symptoms.length,
        totalMedicalReports: reports.length,
        totalReminders: 0 // Update when reminder API available
      });

      // Set recent appointments
      setRecentAppointments(appointments.slice(0, 5));
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
      setError("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeClass = (status) => {
    const classes = {
      pending: "badge-pending",
      confirmed: "badge-confirmed",
      completed: "badge-completed",
      cancelled: "badge-cancelled",
      rejected: "badge-rejected"
    };
    return classes[status] || "badge-pending";
  };

  const getConsultationTypeIcon = (type) => {
    const icons = {
      "video": "🎥",
      "in-person": "🏥",
      "phone": "📱",
      "clinic": "🏥",
      "home-visit": "🏠"
    };
    return icons[String(type || "").toLowerCase()] || "📞";
  };

  const formatConsultationType = (type) => {
    const labels = {
      "video": "Video Call Consultation",
      "in-person": "In-Person Consultation",
      "phone": "Phone Call Consultation",
      "clinic": "Clinic Consultation",
      "home-visit": "Home Visit Consultation"
    };
    return labels[String(type || "").toLowerCase()] || type || "Consultation";
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <Loader2 size={40} className="spin" />
        <p>Loading your dashboard...</p>
      </div>
    );
  }

  return (
    <div className="patient-dashboard-container">
      {/* Welcome Section */}
      <div className="dashboard-welcome">
        <div>
          <p className="eyebrow">PATIENT DASHBOARD</p>
          <h1>Welcome back, {user?.name}! 👋</h1>
          <p className="muted">Here's your personalized health overview.</p>
        </div>
        <Link to="/consultation-services" className="primary-btn">
          <Plus size={18} /> Book Appointment
        </Link>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={20} />
          <p>{error}</p>
        </div>
      )}

      {/* Stats Grid */}
      <section className="stats-grid">
        <StatCard 
          title="Total Appointments" 
          value={stats.totalAppointments.toString()} 
          subtitle="Appointments booked" 
          change={`${stats.upcomingAppointments} upcoming`}
          icon={Calendar}
          color="blue"
        />
        <StatCard 
          title="Upcoming Visits" 
          value={stats.upcomingAppointments.toString()} 
          subtitle="Scheduled soon" 
          change="In next 30 days"
          icon={Activity}
          color="green"
        />
        <StatCard 
          title="Completed Appointments" 
          value={stats.completedAppointments.toString()} 
          subtitle="Past visits" 
          change="All completed"
          icon={Heart}
          color="purple"
        />
        <StatCard 
          title="Symptom Records" 
          value={stats.totalSymptomRecords.toString()} 
          subtitle="Saved records" 
          change="Your health history"
          icon={FileText}
          color="orange"
        />
      </section>

      {/* Main Content Grid */}
      <div className="dashboard-grid">
        {/* Recent Appointments */}
        <div className="panel appointments-panel">
          <div className="panel-heading">
            <div>
              <h3>Recent Appointments</h3>
              <p className="muted">Your upcoming and past consultations</p>
            </div>
            <Link to="/appointments" className="text-link">View all</Link>
          </div>

          {recentAppointments.length === 0 ? (
            <div className="empty-appointments">
              <Calendar size={40} />
              <p>No appointments yet. Book your first consultation!</p>
              <Link to="/consultation-services" className="btn btn-sm btn-primary">
                Book Now
              </Link>
            </div>
          ) : (
            <div className="appointments-list">
              {recentAppointments.map((apt) => (
                <div key={apt._id} className="appointment-card">
                  <div className="appointment-info">
                    <div className="appointment-header">
                      <strong>{apt.doctor?.name || "Doctor"}</strong>
                      <span className={`badge ${getStatusBadgeClass(apt.status)}`}>
                        {apt.status.charAt(0).toUpperCase() + apt.status.slice(1)}
                      </span>
                    </div>
                    <p className="appointment-specialization">
                      {apt.doctor?.specialization || "General Consultation"}
                    </p>
                    <p className="appointment-details">
                      <span>
                        {getConsultationTypeIcon(apt.consultationType)}{" "}
                        {formatConsultationType(apt.consultationType)}
                      </span>
                      <span>📅 {new Date(apt.appointmentDate).toLocaleDateString()}</span>
                    </p>
                  </div>
                  <div className="appointment-fee">
                    <strong>₹{apt.consultationFee}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Appointment Statistics */}
      <div className="panel stats-detailed-panel">
        <div className="panel-heading">
          <div>
            <h3>Appointment Statistics</h3>
            <p className="muted">Your appointment overview</p>
          </div>
        </div>

        <div className="stats-detailed-grid">
          <div className="stat-item">
            <div className="stat-icon pending">
              <Calendar size={24} />
            </div>
            <div>
              <p className="stat-label">Pending</p>
              <strong className="stat-value">{stats.pendingAppointments}</strong>
            </div>
          </div>

          <div className="stat-item">
            <div className="stat-icon confirmed">
              <Heart size={24} />
            </div>
            <div>
              <p className="stat-label">Confirmed</p>
              <strong className="stat-value">-</strong>
            </div>
          </div>

          <div className="stat-item">
            <div className="stat-icon completed">
              <Activity size={24} />
            </div>
            <div>
              <p className="stat-label">Completed</p>
              <strong className="stat-value">{stats.completedAppointments}</strong>
            </div>
          </div>

          <div className="stat-item">
            <div className="stat-icon upcoming">
              <TrendingUp size={24} />
            </div>
            <div>
              <p className="stat-label">Upcoming</p>
              <strong className="stat-value">{stats.upcomingAppointments}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Health Tips */}
      <div className="panel tips-panel">
        <div className="panel-heading">
          <div>
            <h3>Health Tips</h3>
            <p className="muted">Daily wellness recommendations</p>
          </div>
        </div>

        <div className="tips-list">
          <div className="tip-card">
            <span className="tip-icon">💧</span>
            <div>
              <strong>Stay Hydrated</strong>
              <p>Drink at least 8 glasses of water daily for optimal health.</p>
            </div>
          </div>

          <div className="tip-card">
            <span className="tip-icon">🏃</span>
            <div>
              <strong>Exercise Regularly</strong>
              <p>Aim for 150 minutes of moderate physical activity per week.</p>
            </div>
          </div>

          <div className="tip-card">
            <span className="tip-icon">😴</span>
            <div>
              <strong>Get Quality Sleep</strong>
              <p>Maintain a consistent sleep schedule with 7-9 hours nightly.</p>
            </div>
          </div>

          <div className="tip-card">
            <span className="tip-icon">🥗</span>
            <div>
              <strong>Eat Healthy</strong>
              <p>Include fruits, vegetables, and whole grains in your diet.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
