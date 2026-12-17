<<<<<<< HEAD
import React, { useState, useEffect, useMemo } from "react";
=======
import React, { useState, useEffect } from "react";
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import {
  Users,
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Plus,
  Loader,
  ArrowRight,
  Phone,
  FileText,
  Stethoscope,
  Activity,
<<<<<<< HEAD
  Video,
  ChevronLeft,
  ChevronRight,
  RefreshCw
=======
  Video
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, BarChart, Bar, Legend, PieChart, Pie, Cell
} from "recharts";
import StatCard from "../components/StatCard";
import "../styles/doctor-dashboard.css";

export default function DoctorDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [appointmentTrends, setAppointmentTrends] = useState([]);
  const [consultationTypes, setConsultationTypes] = useState([]);
<<<<<<< HEAD
  const [appointments, setAppointments] = useState([]);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  });

  useEffect(() => {
    fetchDashboardData();
    const refreshTimer = window.setInterval(() => fetchDashboardData(false), 15000);
    return () => window.clearInterval(refreshTimer);
=======

  useEffect(() => {
    fetchDashboardData();
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
  }, []);

  const handleStatusChange = async (appointmentId, newStatus) => {
    try {
      setActionLoading(true);
      const token = localStorage.getItem("token");

      const response = await axios.put(
        `http://localhost:5000/api/appointments/${appointmentId}/status`,
        { status: newStatus },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.data.success) {
        setSuccess(`Appointment ${newStatus} successfully!`);
        // Refresh dashboard data
        await fetchDashboardData();
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${newStatus} appointment`);
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

<<<<<<< HEAD
  const fetchDashboardData = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
=======
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
      const response = await axios.get(
        "http://localhost:5000/api/appointments/doctor/appointments",
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        }
      );

      if (response.data.success && response.data.appointments) {
<<<<<<< HEAD
        const doctorAppointments = response.data.appointments;
        setAppointments(doctorAppointments);
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
        // Get dashboard stats
        const statsResponse = await axios.get(
          "http://localhost:5000/api/appointments/dashboard/doctor",
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`
            }
          }
        );

        if (statsResponse.data.success) {
<<<<<<< HEAD
          setDashboardData({
            ...statsResponse.data,
            calendarAppointments: statsResponse.data.calendarAppointments || doctorAppointments,
          });
=======
          setDashboardData(statsResponse.data);
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
        }

        // Calculate trends from appointment data (last 4 weeks)
        const trends = calculateWeeklyTrends(response.data.appointments);
        setAppointmentTrends(trends);

        // Calculate consultation type distribution
        const typeDistribution = calculateConsultationTypes(response.data.appointments);
        setConsultationTypes(typeDistribution);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load dashboard data");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const calculateWeeklyTrends = (appointments) => {
    const trends = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Generate last 4 weeks
    for (let i = 3; i >= 0; i--) {
      const weekStart = new Date(today);
      weekStart.setDate(weekStart.getDate() - i * 7);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);
      weekEnd.setHours(23, 59, 59, 999);

      const weekAppointments = appointments.filter(apt => {
        const aptDate = new Date(apt.appointmentDate);
        return aptDate >= weekStart && aptDate <= weekEnd;
      });

      const completed = weekAppointments.filter(apt => apt.status === "completed").length;
      const pending = weekAppointments.filter(apt => apt.status === "pending").length;
      const confirmed = weekAppointments.filter(apt => apt.status === "confirmed").length;
      const cancelled = weekAppointments.filter(apt => apt.status === "cancelled").length;

      trends.push({
        week: `Week ${4 - i}`,
        completed,
        pending,
        confirmed,
        cancelled
      });
    }

    return trends;
  };

  const calculateConsultationTypes = (appointments) => {
    const types = {};
    
    appointments.forEach(apt => {
      const type = apt.consultationType || "General";
      types[type] = (types[type] || 0) + 1;
    });

    const colors = {
      "video": "#159d81",
      "in-person": "#0ea5e9",
      "phone": "#06b6d4",
      "clinic": "#14b8a6",
      "home-visit": "#8b5cf6",
      "General": "#f59e0b"
    };

    const labels = {
      "video": "Video Call",
      "in-person": "In-Person",
      "phone": "Phone Call",
      "clinic": "Clinic",
      "home-visit": "Home Visit"
    };

    const total = Object.values(types).reduce((a, b) => a + b, 0) || 1;

    return Object.entries(types).map(([name, count]) => ({
      name:
        labels[name] ||
        name.charAt(0).toUpperCase() + name.slice(1),
      value: Math.round((count / total) * 100),
      count,
      fill: colors[name] || "#8b5cf6"
    }));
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

  const getReasonList = (apt) => {
    if (!apt) return [];
    const candidates =
      apt.reasons?.length
        ? apt.reasons
        : apt.patientQuestionnaire?.reasons?.length
          ? apt.patientQuestionnaire.reasons
          : apt.patientQuestionnaire?.basicInfo?.appointmentReasons?.length
            ? apt.patientQuestionnaire.basicInfo.appointmentReasons
            : [
                apt.reason ||
                  apt.patientQuestionnaire?.basicInfo?.appointmentReason ||
                  ""
              ];
    return candidates.filter(Boolean);
  };

  const formatReasons = (apt, fallback = "General consultation") => {
    const list = getReasonList(apt);
    return list.length ? list.join(", ") : fallback;
  };

<<<<<<< HEAD
  const calendarCells = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const offset = (new Date(year, month, 1).getDay() + 6) % 7;
    const days = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, i) => {
      const day = i - offset + 1;
      return day < 1 || day > days ? null : new Date(year, month, day);
    });
  }, [calendarMonth]);

  const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const calendarAppointments = dashboardData?.calendarAppointments || appointments;
  const dayAppointments = calendarAppointments.filter((apt) => {
    const date = new Date(apt.appointmentDate);
    return !Number.isNaN(date.getTime()) && dateKey(date) === selectedCalendarDate && !["cancelled", "rejected"].includes(apt.status);
  }).sort((a, b) => String(a.appointmentTime).localeCompare(String(b.appointmentTime)));
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const scheduledAppointments = calendarAppointments
    .filter((apt) => {
      const date = new Date(apt.appointmentDate);
      date.setHours(0, 0, 0, 0);
      return !Number.isNaN(date.getTime()) && date >= todayStart && !["cancelled", "rejected"].includes(apt.status);
    })
    .sort((a, b) => new Date(a.appointmentDate) - new Date(b.appointmentDate) || String(a.appointmentTime).localeCompare(String(b.appointmentTime)));

=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
  if (loading) {
    return (
      <div className="doctor-dashboard-container">
        <div className="dashboard-loading">
          <Loader size={40} className="spinner" />
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="doctor-dashboard-container">
        <div className="dashboard-error">
          <AlertCircle size={40} />
          <p>{error || "Unable to load dashboard data"}</p>
          <button className="primary-btn" onClick={fetchDashboardData}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="doctor-dashboard-container">
      {/* Error Message */}
      {error && (
        <div className="dashboard-error-message">
          <AlertCircle size={20} />
          <span>{error}</span>
          <button onClick={() => setError(null)}>
            ✕
          </button>
        </div>
      )}

      {/* Success Message */}
      {success && (
        <div className="dashboard-success-message">
          <CheckCircle size={20} />
          <span>{success}</span>
        </div>
      )}

      {/* Professional Header with Welcome Message */}
      <div className="dashboard-header-pro">
        <div className="header-content">
          <div className="header-top">
            <div>
              <h2 className="welcome-greeting">
                Hello, {user?.name || 'Doctor'}!  
              </h2>
              
              <h1 className="dashboard-title">Dashboard</h1>
              <p className="header-subtitle">
                Manage your appointments, patients, and daily activities.
              </p>
            </div>
            <button className="btn-add-appointment" onClick={() => navigate("/doctor-appointments")}>
              <Plus size={18} />
              Manage Appointments
            </button>
          </div>
        </div>
      </div>

      {/* Key Metrics - 4 Column Grid */}
      <section className="metrics-section">
        <div className="metrics-grid">
          <div className="metric-card metric-card-primary">
            <div className="metric-icon">
              <Activity size={24} />
            </div>
            <div className="metric-content">
              <p className="metric-label">Total Appointments</p>
              <h3 className="metric-value">{dashboardData.stats?.total || 0}</h3>
              <p className="metric-change">All time</p>
            </div>
          </div>

          <div className="metric-card metric-card-success">
            <div className="metric-icon">
              <CheckCircle size={24} />
            </div>
            <div className="metric-content">
              <p className="metric-label">Confirmed</p>
              <h3 className="metric-value">{dashboardData.stats?.confirmed || 0}</h3>
              <p className="metric-change">Ready to proceed</p>
            </div>
          </div>

          <div className="metric-card metric-card-warning">
            <div className="metric-icon">
              <Clock size={24} />
            </div>
            <div className="metric-content">
              <p className="metric-label">Pending</p>
              <h3 className="metric-value">{dashboardData.pendingRequests?.length || 0}</h3>
              <p className="metric-change">Awaiting action</p>
            </div>
          </div>

          <div className="metric-card metric-card-info">
            <div className="metric-icon">
              <Users size={24} />
            </div>
            <div className="metric-content">
              <p className="metric-label">Completed</p>
              <h3 className="metric-value">{dashboardData.stats?.completed || 0}</h3>
              <p className="metric-change">This period</p>
            </div>
          </div>
        </div>
      </section>

<<<<<<< HEAD
      <section className="doctor-calendar-section">
        <div className="doctor-calendar-card">
          <div className="doctor-calendar-header">
            <div><h3>Appointment Calendar</h3><p>Patient bookings appear here with their appointment date and time.</p></div>
            <div className="doctor-calendar-nav">
              <button type="button" className="doctor-calendar-refresh" onClick={() => fetchDashboardData(false)} title="Refresh appointments"><RefreshCw size={16} />Refresh</button>
              <button type="button" aria-label="Previous month" onClick={() => setCalendarMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}><ChevronLeft size={18} /></button>
              <strong>{calendarMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</strong>
              <button type="button" aria-label="Next month" onClick={() => setCalendarMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}><ChevronRight size={18} /></button>
            </div>
          </div>
          <div className="doctor-calendar-grid">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <span className="doctor-calendar-weekday" key={day}>{day}</span>)}
            {calendarCells.map((date, index) => {
              if (!date) return <span className="doctor-calendar-blank" key={`blank-${index}`} />;
              const key = dateKey(date);
              const dayItems = calendarAppointments.filter((apt) => {
                const appointmentDate = new Date(apt.appointmentDate);
                return !Number.isNaN(appointmentDate.getTime()) && dateKey(appointmentDate) === key && !["cancelled", "rejected"].includes(apt.status);
              });
              return <button type="button" key={key} className={`doctor-calendar-day ${selectedCalendarDate === key ? "selected" : ""}`} onClick={() => setSelectedCalendarDate(key)} aria-pressed={selectedCalendarDate === key}>
                <span>{date.getDate()}</span>
                {dayItems.length > 0 && <span className="doctor-calendar-count">{dayItems.length} {dayItems.length === 1 ? "booking" : "bookings"}</span>}
                {dayItems.some((apt) => apt.status === "pending") && <i className="pending-dot" title="Pending approval" />}
              </button>;
            })}
          </div>
          <div className="doctor-calendar-agenda">
            <h4>{new Date(`${selectedCalendarDate}T00:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</h4>
            {dayAppointments.length ? dayAppointments.map((apt) => <div className="doctor-calendar-appointment" key={apt._id}>
              <time>{apt.appointmentTime}</time><div><strong>{apt.patientDetails?.name || apt.patient?.name || "Patient"}</strong><span>{formatReasons(apt)}</span></div><span className={`doctor-calendar-status ${apt.status}`}>{apt.status === "confirmed" ? "Approved" : apt.status === "pending" ? "Awaiting approval" : String(apt.status || "").replace(/^./, (char) => char.toUpperCase())}</span>
            </div>) : <p className="doctor-calendar-empty">No appointments on this date.</p>}
          </div>
          <div className="doctor-calendar-upcoming">
            <h4>Upcoming and pending bookings</h4>
            {scheduledAppointments.length ? scheduledAppointments.map((apt) => {
              const appointmentDate = new Date(apt.appointmentDate);
              const key = dateKey(appointmentDate);
              return <button type="button" className="doctor-calendar-upcoming-row" key={apt._id} onClick={() => { setCalendarMonth(new Date(appointmentDate.getFullYear(), appointmentDate.getMonth(), 1)); setSelectedCalendarDate(key); }}>
                <time>{appointmentDate.toLocaleDateString()} · {apt.appointmentTime || "Time not set"}</time>
                <strong>{apt.patientDetails?.name || apt.patient?.name || "Patient"}</strong>
                <span className={`doctor-calendar-status ${apt.status}`}>{apt.status === "confirmed" ? "Approved" : apt.status === "pending" ? "Awaiting approval" : String(apt.status || "").replace(/^./, (char) => char.toUpperCase())}</span>
              </button>;
            }) : <p className="doctor-calendar-empty">New bookings will appear here.</p>}
          </div>
        </div>
      </section>

=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
      {/* Charts Section - Two Column */}
      <section className="charts-section">
        <div className="chart-wrapper appointment-trends">
          <div className="chart-header">
            <div>
              <h3>Appointment Trends</h3>
              <p>Your appointment activity over the past month</p>
            </div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={appointmentTrends}>
                <defs>
                  <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#14b8a6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorPending" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="week" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px"
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="completed" 
                  stroke="#14b8a6" 
                  fillOpacity={1} 
                  fill="url(#colorCompleted)" 
                />
                <Area 
                  type="monotone" 
                  dataKey="pending" 
                  stroke="#f59e0b" 
                  fillOpacity={1} 
                  fill="url(#colorPending)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-wrapper consultation-types">
          <div className="chart-header">
            <div>
              <h3>Consultation Types</h3>
              <p>Distribution of consultation methods</p>
            </div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={consultationTypes}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {consultationTypes.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Quick Actions - Professional Grid */}
      <section className="actions-section">
        <div className="section-header">
          <h3>Quick Access</h3>
          <p>Manage your practice efficiently</p>
        </div>
        
        <div className="actions-grid">
          <button className="action-card action-appointments" onClick={() => navigate("/doctor-appointments")}>
            <div className="action-icon">
              <Calendar size={28} />
            </div>
            <div className="action-text">
              <h4>Manage Appointments</h4>
              <p>View, accept, or reschedule appointments</p>
            </div>
            <ArrowRight size={20} />
          </button>

          <button className="action-card action-patients" onClick={() => navigate("/doctor-patients")}>
            <div className="action-icon">
              <Users size={28} />
            </div>
            <div className="action-text">
              <h4>Patient Records</h4>
              <p>View and manage patient information</p>
            </div>
            <ArrowRight size={20} />
          </button>

          <button className="action-card action-reports" onClick={() => navigate("/doctor-medical-reports")}>
            <div className="action-icon">
              <FileText size={28} />
            </div>
            <div className="action-text">
              <h4>Medical Reports</h4>
              <p>Review and upload patient reports</p>
            </div>
            <ArrowRight size={20} />
          </button>

          <button className="action-card action-schedule" onClick={() => navigate("/doctor-appointments")}>
            <div className="action-icon">
              <Stethoscope size={28} />
            </div>
            <div className="action-text">
              <h4>Consultation Manager</h4>
              <p>Manage your availability and consultations</p>
            </div>
            <ArrowRight size={20} />
          </button>
        </div>
      </section>

      {/* Pending Requests - Professional Card */}
      {dashboardData.pendingRequests && dashboardData.pendingRequests.length > 0 && (
        <section className="pending-section">
          <div className="section-header">
            <h3>Pending Appointment Requests</h3>
            <button className="view-all-link" onClick={() => navigate("/doctor-appointments")}>
              View all →
            </button>
          </div>

          <div className="pending-cards">
            {dashboardData.pendingRequests.slice(0, 3).map((apt) => (
              <div key={apt._id} className="pending-card">
                <div className="pending-status-badge">
                  <AlertCircle size={16} />
                  Pending Review
                </div>

                <div className="pending-patient-info">
                  <div className="patient-avatar-sm">
                    {(apt.patientDetails?.name || apt.patient?.name || "P").charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="patient-name">{apt.patientDetails?.name || apt.patient?.name || "Patient"}</p>
                    <p className="patient-reason">{formatReasons(apt)}</p>
                  </div>
                </div>

                <div className="pending-meta">
                  <span className={`pending-type-chip ${String(apt.consultationType || "").toLowerCase() === "video" ? "is-video" : ""}`}>
                    {String(apt.consultationType || "").toLowerCase() === "video" && <Video size={14} />}
                    {formatConsultationType(apt.consultationType)}
                  </span>
                  {apt.bookingFor === "someone-else" && apt.patient?.name && (
                    <span className="pending-booked-by">Booked by {apt.patient.name}</span>
                  )}
                </div>

                <div className="pending-datetime">
                  <Clock size={16} />
                  <span>{new Date(apt.appointmentDate).toLocaleDateString()} at {apt.appointmentTime}</span>
                </div>

                <div className="pending-actions">
                  <button 
                    className="btn-accept" 
                    onClick={() => handleStatusChange(apt._id, "confirmed")}
                    disabled={actionLoading}
                  >
                    <CheckCircle size={16} />
                    {actionLoading ? "Processing..." : "Accept"}
                  </button>
                  <button 
                    className="btn-reject" 
                    onClick={() => handleStatusChange(apt._id, "rejected")}
                    disabled={actionLoading}
                  >
                    <AlertCircle size={16} />
                    {actionLoading ? "Processing..." : "Reject"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Today's Schedule - Professional List */}
      {dashboardData.todayAppointments && dashboardData.todayAppointments.length > 0 && (
        <section className="today-section">
          <div className="section-header">
            <h3>Today's Appointments</h3>
            <span className="appointment-count">{dashboardData.todayAppointments.length} scheduled</span>
          </div>

          <div className="today-timeline">
            {dashboardData.todayAppointments.map((apt, index) => (
              <div key={apt._id} className="timeline-item">
                <div className="timeline-time">
                  <span className="time-badge">{apt.appointmentTime}</span>
                </div>
                <div className="timeline-content">
                  <div className="timeline-header">
                    <strong>{apt.patientDetails?.name || apt.patient?.name || "Patient"}</strong>
                    <span className="consultation-type">
                      {formatConsultationType(apt.consultationType)}
                    </span>
                  </div>
                  <p className="timeline-reason">{formatReasons(apt)}</p>
                  <button 
                    className="timeline-link"
                    onClick={() => navigate("/doctor-appointments")}
                  >
                    View details →
                  </button>
                </div>
                {index !== dashboardData.todayAppointments.length - 1 && <div className="timeline-divider"></div>}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
