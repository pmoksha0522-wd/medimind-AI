import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import {
  Menu, X, Bell, User, LogOut, ChevronDown, CheckCheck, Loader2,
  LayoutDashboard, Activity, Stethoscope, FileText,
  CalendarDays, Pill, ChartNoAxesCombined, Users,
<<<<<<< HEAD
  Settings, HeartPulse, Sun, Moon
=======
  Settings, HeartPulse
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
} from "lucide-react";
import "../styles/navigation.css";

const API_URL = "http://localhost:5000/api";

const formatNotificationTime = (dateValue) => {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
};

export default function Navigation() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
<<<<<<< HEAD
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem("medimind-theme") || "light"; }
    catch { return "light"; }
  });
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notificationDropdownOpen, setNotificationDropdownOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState("");
  const notificationRef = useRef(null);

  const fetchNotifications = async (showLoader = false) => {
    if (!user) return;
    const token = localStorage.getItem("token");
    if (!token) return;

    if (showLoader) {
      setNotificationsLoading(true);
      setNotificationsError("");
    }

    try {
      const response = await axios.get(`${API_URL}/notifications?limit=10`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        const list = response.data.notifications || [];
        setNotifications(list);
        setUnreadCount(
          typeof response.data.unreadCount === "number"
            ? response.data.unreadCount
            : list.filter((item) => !item.isRead).length
        );
      }
    } catch (err) {
      console.error("Error fetching notifications:", err);
      if (showLoader) {
        setNotificationsError(
          err.response?.data?.message || "Unable to load notifications"
        );
      }
    } finally {
      if (showLoader) setNotificationsLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    fetchNotifications(false);
  }, [user?.id, user?._id]);

  useEffect(() => {
    if (!notificationDropdownOpen) return;

    const handleClickOutside = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setNotificationDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [notificationDropdownOpen]);

  useEffect(() => {
    setNotificationDropdownOpen(false);
    setProfileDropdownOpen(false);
  }, [location.pathname]);

<<<<<<< HEAD
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("medimind-theme", theme); } catch { /* Keep theme active for this session. */ }
  }, [theme]);

  if (!user || typeof user !== "object" || !user.role) return null;
=======
  if (!user) return null;
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7

  const toggleNotifications = () => {
    const next = !notificationDropdownOpen;
    setNotificationDropdownOpen(next);
    if (next) {
      setProfileDropdownOpen(false);
      fetchNotifications(true);
    }
  };

  const handleMarkAsRead = async (notification) => {
    if (!notification || notification.isRead) return;
    try {
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${API_URL}/notifications/${notification._id}/read`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (response.data.success) {
        setNotifications((prev) =>
          prev.map((item) =>
            item._id === notification._id ? { ...item, isRead: true } : item
          )
        );
        setUnreadCount((prev) => Math.max(prev - 1, 0));
      }
    } catch (err) {
      console.error("Error marking notification as read:", err);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;
    try {
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${API_URL}/notifications/read-all`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (response.data.success) {
        setNotifications((prev) =>
          prev.map((item) => ({ ...item, isRead: true }))
        );
        setUnreadCount(0);
      }
    } catch (err) {
      console.error("Error marking all notifications as read:", err);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

<<<<<<< HEAD
  const toggleTheme = () => setTheme((current) => current === "dark" ? "light" : "dark");

=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + "/");

  const profilePath = user.role === "doctor" ? "/doctor-profile" : "/profile";
  const profileLabel = user.role === "doctor" ? "Doctor Profile" : "My Profile";

  // Navigation items based on role
  const getNavigationItems = () => {
    const common = [
<<<<<<< HEAD
      ...(user.role === "patient" ? [] : [{ name: profileLabel, path: profilePath, icon: User }]),
=======
      { name: profileLabel, path: profilePath, icon: User },
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    ];

    const staffNotifications =
      user.role !== "patient"
        ? [{ name: "Notifications", path: "/notifications", icon: Bell }]
        : [];

    const patientDashboard = [
      { name: "Dashboard", path: "/", icon: LayoutDashboard },
    ];

    const doctorDashboard = [
      { name: "Dashboard", path: "/doctor-dashboard", icon: LayoutDashboard },
    ];

    const adminDashboard = [
      { name: "Dashboard", path: "/", icon: LayoutDashboard },
    ];

    const patient = [
<<<<<<< HEAD
      { name: "Book Appointment", path: "/consultation-services", icon: CalendarDays },
      { name: "Appointments", path: "/appointments", icon: CalendarDays },
      { name: "Browse Doctors", path: "/browse-doctors", icon: HeartPulse },
      { name: "Symptom Checker", path: "/symptoms", icon: Stethoscope },
      { name: "Medical Reports", path: "/reports", icon: FileText },
      { name: "Medicine Reminders", path: "/reminders", icon: Pill },
      { name: "AI Prediction", path: "/prediction", icon: Activity },
=======
      { name: "AI Prediction", path: "/prediction", icon: Activity },
      { name: "Symptom Checker", path: "/symptoms", icon: Stethoscope },
      { name: "Medical Reports", path: "/reports", icon: FileText },
      { name: "Appointments", path: "/appointments", icon: CalendarDays },
      { name: "Appointment Dashboard", path: "/appointment-dashboard", icon: CalendarDays },
      { name: "Browse Doctors", path: "/browse-doctors", icon: HeartPulse },
      { name: "Book Appointment", path: "/consultation-services", icon: CalendarDays },
      { name: "Medicine Reminders", path: "/reminders", icon: Pill },
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
      { name: "Health Analytics", path: "/analytics", icon: ChartNoAxesCombined },
    ];

    const doctor = [
      { name: "Appointments", path: "/appointments", icon: CalendarDays },
<<<<<<< HEAD
      { name: "Patient Records", path: "/doctor-patients", icon: FileText },
      { name: "Medical Reports", path: "/doctor-medical-reports", icon: FileText },
=======
      { name: "Patient Records", path: "/patient-records", icon: FileText },
      { name: "Medical Reports", path: "/reports", icon: FileText },
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    ];

    const admin = [
      { name: "Admin Dashboard", path: "/admin-dashboard", icon: Settings },
      { name: "Manage Patients", path: "/admin/patients", icon: Users },
      { name: "Manage Doctors", path: "/admin/doctors", icon: Stethoscope },
      { name: "Manage Appointments", path: "/admin/appointments", icon: CalendarDays },
      { name: "User Management", path: "/admin/users", icon: Users },
    ];

    let roleItems = [];
    let dashboardItems = [];
    
    if (user.role === "patient") {
      roleItems = patient;
      dashboardItems = patientDashboard;
    } else if (user.role === "doctor") {
      roleItems = doctor;
      dashboardItems = doctorDashboard;
    } else if (user.role === "admin") {
      roleItems = admin;
      dashboardItems = adminDashboard;
    }

    return [...dashboardItems, ...roleItems, ...staffNotifications, ...common];
  };

  const navigationItems = getNavigationItems();

  return (
    <nav className="main-navigation">
      <div className="nav-container">
        {/* Logo */}
        <Link to="/" className="nav-logo">
          <div className="logo-icon">
            <HeartPulse size={28} />
          </div>
          <div className="logo-text">
            <h1>MediMind<span>AI</span></h1>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <div className="nav-menu desktop">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-link ${isActive(item.path) ? "active" : ""}`}
                title={item.name}
              >
                <Icon size={18} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </div>

        {/* Right Section */}
        <div className="nav-right">
<<<<<<< HEAD
          <button
            type="button"
            className="theme-toggle-btn"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
            <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
          </button>
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
          {/* Notifications Dropdown */}
          <div className="notification-dropdown" ref={notificationRef}>
            <button
              type="button"
              className="nav-icon-btn"
              title="Notifications"
              aria-label="Notifications"
              aria-haspopup="true"
              aria-expanded={notificationDropdownOpen}
              onClick={toggleNotifications}
            >
              <Bell size={22} />
              {unreadCount > 0 && (
                <span className="notification-badge">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {notificationDropdownOpen && (
              <div className="notification-popup" role="dialog" aria-label="Notifications">
                <div className="notification-popup-header">
                  <div>
                    <strong>Notifications</strong>
                    <span className="notification-popup-subtitle">
                      {unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}
                    </span>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="notification-mark-all"
                      onClick={handleMarkAllAsRead}
                    >
                      <CheckCheck size={14} />
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="notification-popup-body">
                  {notificationsLoading ? (
                    <div className="notification-popup-state">
                      <Loader2 size={22} className="notification-popup-spinner" />
                      <p>Loading notifications...</p>
                    </div>
                  ) : notificationsError ? (
                    <div className="notification-popup-state notification-popup-error">
                      <p>{notificationsError}</p>
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="notification-popup-state">
                      <Bell size={24} />
                      <p>No notifications yet</p>
                    </div>
                  ) : (
                    notifications.map((notification) => (
                      <button
                        type="button"
                        key={notification._id}
                        className={`notification-popup-item ${notification.isRead ? "" : "unread"}`}
                        onClick={() => handleMarkAsRead(notification)}
                      >
                        <span className="notification-popup-icon">
                          <Bell size={16} />
                        </span>
                        <span className="notification-popup-content">
                          <span className="notification-popup-title">
                            <strong>{notification.title}</strong>
                            {!notification.isRead && (
                              <span className="notification-popup-dot" />
                            )}
                          </span>
                          <span className="notification-popup-message">
                            {notification.message}
                          </span>
                          <small>{formatNotificationTime(notification.createdAt)}</small>
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Dropdown */}
          <div className="profile-dropdown">
            <button
              className="profile-btn"
              onClick={() => {
                setNotificationDropdownOpen(false);
                setProfileDropdownOpen(!profileDropdownOpen);
              }}
            >
              <div className="profile-avatar">
                {user.name ? user.name.charAt(0).toUpperCase() : "U"}
              </div>
              <span className="profile-name">{user.name}</span>
              <ChevronDown size={18} />
            </button>

            {profileDropdownOpen && (
              <div className="dropdown-menu">
                <div className="dropdown-header">
                  <div className="dropdown-avatar">
                    {user.name ? user.name.charAt(0).toUpperCase() : "U"}
                  </div>
                  <div>
                    <p className="dropdown-name">{user.name}</p>
                    <p className="dropdown-email">{user.email}</p>
                    <p className="dropdown-role">{user.role.toUpperCase()}</p>
                  </div>
                </div>

                <div className="dropdown-divider"></div>

                <Link
                  to={profilePath}
                  className="dropdown-item"
                  onClick={() => setProfileDropdownOpen(false)}
                >
                  <User size={18} />
                  <span>{profileLabel}</span>
                </Link>

                <Link
                  to="/settings"
                  className="dropdown-item"
                  onClick={() => setProfileDropdownOpen(false)}
                >
                  <Settings size={18} />
                  <span>Settings</span>
                </Link>

                <div className="dropdown-divider"></div>

                <button
                  className="dropdown-item logout"
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    handleLogout();
                  }}
                >
                  <LogOut size={18} />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            className="mobile-menu-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="mobile-nav-menu">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`mobile-nav-link ${isActive(item.path) ? "active" : ""}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                <Icon size={20} />
                <span>{item.name}</span>
              </Link>
            );
          })}

          <div className="mobile-nav-divider"></div>

          <button
            className="mobile-nav-logout"
            onClick={() => {
              setMobileMenuOpen(false);
              handleLogout();
            }}
          >
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        </div>
      )}
    </nav>
  );
}
