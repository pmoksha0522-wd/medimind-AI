import { useState } from "react";
import { Pill, Plus, Clock, Trash2 } from "lucide-react";

export default function Reminders() {
  const [items, setItems] = useState([]);
  const [medicine, setMedicine] = useState("");
  const [time, setTime] = useState("");

  function addReminder(e) {
    e.preventDefault();
    setItems(prev => [...prev, {id:Date.now(), medicine, time}]);
    setMedicine("");
    setTime("");
  }

  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">DAILY WELLNESS</p><h1>Medicine Reminders</h1>
        <p className="muted">Organize reminders for medicines prescribed by your healthcare professional.</p></div></div>

      <div className="panel form-panel">
        <h3><Plus size={19}/> Add a Reminder</h3>
        <form className="reminder-form" onSubmit={addReminder}>
          <label>Medicine name<input required value={medicine} onChange={e=>setMedicine(e.target.value)} placeholder="Enter prescribed medicine name"/></label>
          <label>Reminder time<input required type="time" value={time} onChange={e=>setTime(e.target.value)}/></label>
          <button className="primary-btn" type="submit">Add Reminder</button>
        </form>
      </div>

      <div className="panel">
        <h3>Your Reminders</h3>
        {items.length === 0 ? <div className="empty-state"><Pill size={35}/><p>No reminders added yet.</p></div> :
          items.map(item => <div className="reminder-item" key={item.id}>
            <div className="quick-icon green"><Pill/></div>
            <div className="file-details"><strong>{item.medicine}</strong><small><Clock size={13}/> {item.time}</small></div>
            <button className="icon-button danger" onClick={()=>setItems(items.filter(x=>x.id!==item.id))} aria-label="Delete reminder"><Trash2/></button>
          </div>)}
      </div>
    </>
  );
}