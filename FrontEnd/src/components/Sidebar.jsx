
import {
  LayoutDashboard,
  Activity,
  Stethoscope,
  FileText,
  CalendarDays,
  Pill,
  ChartNoAxesCombined,
  Bell,
  UserRound,
  HeartPulse,
  LogOut
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const baseMenu = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "AI Prediction", path: "/prediction", icon: Activity },
  { name: "Symptom Checker", path: "/symptoms", icon: Stethoscope },
  { name: "Medical Reports", path: "/reports", icon: FileText },
  { name: "Appointments", path: "/appointments", icon: CalendarDays },
<<<<<<< HEAD
=======
  { name: "Appointment Dashboard", path: "/appointment-dashboard", icon: CalendarDays },
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
  { name: "Dashboard", path: "/doctor-dashboard", icon: LayoutDashboard },
  { name: "Browse Doctors", path: "/browse-doctors", icon: HeartPulse },
  { name: "Book Appointment", path: "/consultation-services", icon: HeartPulse },
  { name: "Medicine Reminders", path: "/reminders", icon: Pill },
  { name: "Health Analytics", path: "/analytics", icon: ChartNoAxesCombined },
  { name: "Notifications", path: "/notifications", icon: Bell },
  { name: "My Profile", path: "/profile", icon: UserRound }
];

export default function Sidebar() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  // Filter menu items based on role
  const getFilteredMenu = () => {
<<<<<<< HEAD
    if (!user || typeof user !== "object" || !user.role) return [];

    if (user.role === "patient") {
      const patientPaths = [
        "/", "/consultation-services", "/appointments", "/browse-doctors",
        "/symptoms", "/reports", "/reminders", "/prediction", "/analytics"
      ];
      return patientPaths.map(path => baseMenu.find(item => item.path === path)).filter(Boolean);
=======
    if (!user) return [];

    if (user.role === "patient") {
      // For patients: show Dashboard (not doctor's Dashboard) and hide the standalone Notifications page
      return baseMenu.filter(
        item => item.path !== "/doctor-dashboard" && item.path !== "/notifications"
      );
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    } else if (user.role === "doctor") {
      // For doctors: show only doctor-specific items
      return baseMenu.filter(item => {
        // Exclude patient-only items
        if (["/prediction", "/symptom-checker", "/browse-doctors", "/consultation-services", "/appointment-dashboard", "/analytics"].includes(item.path)) {
          return false;
        }
        return true;
      });
    } else if (user.role === "admin") {
      // For admin: show Dashboard (not doctor's Dashboard)
      return baseMenu.filter(item => item.path !== "/doctor-dashboard");
    }

    return baseMenu;
  };

  const menu = getFilteredMenu();

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <HeartPulse size={25} />
        </div>
        <div>
          <h2>
            MediMind<span> AI</span>
          </h2>
          <small>SMART HEALTHCARE</small>
        </div>
      </div>

      <p className="menu-heading">MAIN MENU</p>

      <nav className="side-menu">
        {menu.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              to={item.path}
              end={item.path === "/"}
              key={item.path}
              className={({ isActive }) =>
                `nav-item ${isActive ? "active" : ""}`
              }
            >
              <Icon size={19} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="help-card">
          <div className="help-icon">
            <HeartPulse size={21} />
          </div>
          <strong>Stay Healthy!</strong>
          <p>
            Keep track of your health and wellness every day.
          </p>
        </div>

        <small className="version">
          MediMind AI · Version 1.0
        </small>

        <button onClick={handleLogout} className="logout-btn">
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </aside>
  );
}
