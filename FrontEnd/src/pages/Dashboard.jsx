import {
  HeartPulse, Activity, CalendarCheck, FileText,
  ArrowUpRight, ArrowRight, Clock, Plus
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from "recharts";
import { Link } from "react-router-dom";
import StatCard from "../components/StatCard";
import "../styles/dashboard.css";

const healthData = [
  { day: "Mon", value: 65 },
  { day: "Tue", value: 72 },
  { day: "Wed", value: 68 },
  { day: "Thu", value: 82 },
  { day: "Fri", value: 75 },
  { day: "Sat", value: 88 },
  { day: "Sun", value: 84 }
];

const activities = [
  { title: "Health profile updated", time: "Today · 9:30 AM", icon: HeartPulse },
  { title: "Medical report added", time: "Yesterday · 4:15 PM", icon: FileText },
  { title: "Appointment reminder", time: "Yesterday · 10:00 AM", icon: CalendarCheck }
];

export default function Dashboard() {
  let greetingName = "there";
  try {
    const signedInUser = JSON.parse(localStorage.getItem("user") || "null");
    greetingName = signedInUser?.name?.trim().split(/\s+/)[0] || greetingName;
  } catch {
    greetingName = "there";
  }
  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div className="header-content">
          <p className="eyebrow">YOUR HEALTH MATTERS</p>
          <h1>Hello, {greetingName}! <span>👋</span></h1>
          <p className="header-subtitle">Here's your personal health overview for today.</p>
        </div>
        <Link to="/prediction" className="primary-btn">
          <Plus size={18} /> New Health Check
        </Link>
      </div>

      <div className="health-banner">
        <div className="banner-content">
          <span className="banner-label">YOUR HEALTH COMPANION</span>
          <h2>Take charge of your health journey.</h2>
          <p>Track your health records, understand your health trends and stay connected with your care team.</p>
          <Link to="/analytics" className="banner-link">
            Explore health analytics <ArrowRight size={17} />
          </Link>
        </div>
        <div className="banner-art">
          <div className="banner-circle"><HeartPulse size={76} /></div>
          <span className="floating-heart">♥</span>
        </div>
      </div>

      <section className="stats-section">
        <div className="stats-grid">
          <StatCard title="Health Checks" value="12" subtitle="Total completed" change="+3 this month" icon={Activity} color="green" />
          <StatCard title="Appointments" value="02" subtitle="Upcoming visits" change="1 this week" icon={CalendarCheck} color="blue" />
          <StatCard title="Medical Reports" value="08" subtitle="Reports stored" change="+2 recently" icon={FileText} color="purple" />
          <StatCard title="Health Records" value="16" subtitle="Records tracked" change="Updated" icon={HeartPulse} color="orange" />
        </div>
      </section>

      <section className="dashboard-main">
        <div className="dashboard-grid">
          <div className="chart-section">
            <div className="panel chart-panel">
              <div className="panel-heading">
                <div>
                  <h3>Health Activity</h3>
                  <p className="muted">Your weekly health activity overview</p>
                </div>
                <span className="period-pill">This week <ArrowUpRight size={14} /></span>
              </div>

              <div className="chart-area">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={healthData}>
                    <defs>
                      <linearGradient id="healthColor" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#18a889" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#18a889" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f4" />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} />
                    <YAxis hide />
                    <Tooltip />
                    <Area type="monotone" dataKey="value" stroke="#18a889" strokeWidth={3} fill="url(#healthColor)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="chart-note">Demo activity data – connect real health records for actual trends.</p>
            </div>
          </div>

          <div className="actions-section">
            <div className="panel quick-panel">
              <div className="panel-heading">
                <div>
                  <h3>Quick Actions</h3>
                  <p className="muted">What would you like to do?</p>
                </div>
              </div>

              <div className="quick-actions-list">
                <Link to="/prediction" className="quick-action">
                  <div className="quick-icon green"><Activity size={20} /></div>
                  <div className="quick-action-text">
                    <strong>AI Health Prediction</strong>
                    <small>Explore health risk estimates</small>
                  </div>
                  <ArrowRight size={17} />
                </Link>

                <Link to="/symptoms" className="quick-action">
                  <div className="quick-icon blue"><HeartPulse size={20} /></div>
                  <div className="quick-action-text">
                    <strong>Check Symptoms</strong>
                    <small>Record how you are feeling</small>
                  </div>
                  <ArrowRight size={17} />
                </Link>

                <Link to="/appointments" className="quick-action">
                  <div className="quick-icon purple"><CalendarCheck size={20} /></div>
                  <div className="quick-action-text">
                    <strong>Book Appointment</strong>
                    <small>Connect with a doctor</small>
                  </div>
                  <ArrowRight size={17} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="panel activity-panel">
        <div className="panel-heading">
          <div>
            <h3>Recent Activity</h3>
            <p className="muted">Your latest healthcare updates</p>
          </div>
          <Link to="/notifications" className="text-link">View all</Link>
        </div>

        <div className="activity-list">
          {activities.map((item, index) => {
            const Icon = item.icon;
            return (
              <div className="activity-item" key={index}>
                <div className="activity-icon"><Icon size={19} /></div>
                <div className="activity-details">
                  <strong>{item.title}</strong>
                  <small><Clock size={13} /> {item.time}</small>
                </div>
                <span className="activity-status">Completed</span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
