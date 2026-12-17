import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  Users,
  Stethoscope,
  Calendar,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Loader,
  ArrowRight
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from "recharts";
import StatCard from "../components/StatCard";
import "../styles/admin-dashboard.css";

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        "http://localhost:5000/api/admin/dashboard",
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        }
      );

      if (response.data.success) {
        setDashboardData(response.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load dashboard");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-dashboard-container">
        <div className="dashboard-loading">
          <Loader size={40} className="spinner" />
          <p>Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="admin-dashboard-container">
        <div className="dashboard-error">
          <AlertCircle size={40} />
          <p>{error || "Unable to load dashboard"}</p>
          <button className="primary-btn" onClick={fetchDashboardStats}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { stats, charts, recentRegistrations, recentAppointments } = dashboardData;

  return (
    <div className="admin-dashboard-container">
      {/* Page Header */}
      <div className="page-header">
        <h1>Admin Dashboard</h1>
        <p>System overview and management</p>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <StatCard
          title="Total Users"
          value={stats.totalUsers}
          subtitle="Registered users"
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Total Patients"
          value={stats.totalPatients}
          subtitle="Active patients"
          icon={Users}
          color="green"
        />
        <StatCard
          title="Total Doctors"
          value={stats.totalDoctors}
          subtitle="Registered doctors"
          icon={Stethoscope}
          color="purple"
        />
        <StatCard
          title="Pending Approvals"
          value={stats.pendingDoctorApprovals}
          subtitle="Doctor registrations"
          icon={AlertCircle}
          color="orange"
        />
      </div>

      {/* Appointment Stats */}
      <div className="stats-grid">
        <StatCard
          title="Total Appointments"
          value={stats.totalAppointments}
          subtitle="All time"
          icon={Calendar}
          color="teal"
        />
        <StatCard
          title="Completed"
          value={stats.completedAppointments}
          subtitle="Finished"
          icon={CheckCircle}
          color="green"
        />
        <StatCard
          title="Pending"
          value={stats.pendingAppointments}
          subtitle="Awaiting action"
          icon={AlertCircle}
          color="orange"
        />
        <StatCard
          title="Cancelled"
          value={stats.cancelledAppointments}
          subtitle="Cancelled"
          icon={TrendingUp}
          color="red"
        />
      </div>

      {/* Charts Section */}
      <div className="charts-grid">
        {/* Appointment Trends */}
        {charts.appointmentTrends && charts.appointmentTrends.length > 0 && (
          <div className="chart-panel">
            <h3>Appointment Trends (30 Days)</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={charts.appointmentTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="_id" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="completed" fill="#10b981" />
                <Bar dataKey="pending" fill="#f59e0b" />
                <Bar dataKey="cancelled" fill="#ef4444" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* User Registration Trends */}
        {charts.userRegistrationTrends && charts.userRegistrationTrends.length > 0 && (
          <div className="chart-panel">
            <h3>User Registration Trends (30 Days)</h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={charts.userRegistrationTrends}>
                <defs>
                  <linearGradient id="colorPatients" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorDoctors" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="_id" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="patients" stroke="#3b82f6" fillOpacity={1} fill="url(#colorPatients)" />
                <Area type="monotone" dataKey="doctors" stroke="#8b5cf6" fillOpacity={1} fill="url(#colorDoctors)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Recent Data Tables */}
      <div className="data-grid">
        {/* Recent Registrations */}
        {recentRegistrations && recentRegistrations.length > 0 && (
          <div className="data-panel">
            <div className="panel-header">
              <h3>Recent Registrations</h3>
              <a href="/admin/users" className="text-link">View all</a>
            </div>
            <div className="data-list">
              {recentRegistrations.map((user) => (
                <div key={user._id} className="data-item">
                  <div>
                    <p className="item-name">{user.name}</p>
                    <p className="item-email">{user.email}</p>
                  </div>
<<<<<<< HEAD
                  <span className={`badge badge-${user?.role || "unknown"}`}>
                    {user?.role || "Unknown"}
=======
                  <span className={`badge badge-${user.role}`}>
                    {user.role}
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Appointments */}
        {recentAppointments && recentAppointments.length > 0 && (
          <div className="data-panel">
            <div className="panel-header">
              <h3>Recent Appointments</h3>
              <a href="/admin/appointments" className="text-link">View all</a>
            </div>
            <div className="data-list">
              {recentAppointments.map((apt) => (
                <div key={apt._id} className="data-item">
                  <div>
                    <p className="item-name">{apt.patient?.name}</p>
                    <p className="item-email">{apt.doctor?.name}</p>
                  </div>
                  <span className={`badge badge-${apt.status}`}>
                    {apt.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="quick-actions">
        <h3>Quick Actions</h3>
        <div className="action-buttons">
          <a href="/admin/users" className="action-btn">
            <Users size={20} />
            <span>Manage Users</span>
            <ArrowRight size={16} />
          </a>
          <a href="/admin/doctors" className="action-btn">
            <Stethoscope size={20} />
            <span>Manage Doctors</span>
            <ArrowRight size={16} />
          </a>
          <a href="/admin/appointments" className="action-btn">
            <Calendar size={20} />
            <span>Manage Appointments</span>
            <ArrowRight size={16} />
          </a>
          <a href="/admin/approvals" className="action-btn">
            <AlertCircle size={20} />
            <span>Doctor Approvals</span>
            <ArrowRight size={16} />
          </a>
        </div>
      </div>
    </div>
  );
}
