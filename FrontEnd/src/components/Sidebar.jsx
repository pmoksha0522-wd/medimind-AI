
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

const menu = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "AI Prediction", path: "/prediction", icon: Activity },
  { name: "Symptom Checker", path: "/symptoms", icon: Stethoscope },
  { name: "Medical Reports", path: "/reports", icon: FileText },
  { name: "Appointments", path: "/appointments", icon: CalendarDays },
  { name: "Appointment Dashboard", path: "/appointment-dashboard", icon: CalendarDays },
  { name: "Doctor Dashboard", path: "/doctor-dashboard", icon: Stethoscope },
  { name: "Browse Doctors", path: "/browse-doctors", icon: HeartPulse },
  { name: "Book Appointment", path: "/consultation-services", icon: HeartPulse },
  { name: "Medicine Reminders", path: "/reminders", icon: Pill },
  { name: "Health Analytics", path: "/analytics", icon: ChartNoAxesCombined },
  { name: "Notifications", path: "/notifications", icon: Bell },
  { name: "My Profile", path: "/profile", icon: UserRound }
];

export default function Sidebar() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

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
