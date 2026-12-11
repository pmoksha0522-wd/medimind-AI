import { Bell, CalendarDays, FileText, HeartPulse } from "lucide-react";

const notifications = [
  {title:"Welcome to MediMind AI",message:"Your healthcare dashboard is ready to explore.",time:"Just now",icon:HeartPulse},
  {title:"Keep your reports organized",message:"You can upload your medical documents in Medical Reports.",time:"Today",icon:FileText},
  {title:"Appointment feature",message:"You can submit a demo appointment request.",time:"Today",icon:CalendarDays}
];

export default function Notifications() {
  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">UPDATES</p><h1>Notifications</h1>
        <p className="muted">Your healthcare updates and reminders.</p></div></div>
      <div className="panel">
        {notifications.map((n,i)=>{
          const Icon=n.icon;
          return <div className="notification-item" key={i}>
            <div className="quick-icon green"><Icon size={20}/></div>
            <div className="notification-text"><strong>{n.title}</strong><p>{n.message}</p><small>{n.time}</small></div>
            <span className="unread-dot"/>
          </div>;
        })}
      </div>
    </>
  );
}