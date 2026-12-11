import { useState } from "react";
import { Stethoscope, Info } from "lucide-react";

const symptomsList = [
  "Headache", "Fever", "Cough", "Fatigue", "Body pain",
  "Sore throat", "Nausea", "Dizziness", "Shortness of breath"
];

export default function Symptoms() {
  const [selected, setSelected] = useState([]);
  const [duration, setDuration] = useState("1 day");
  const [notes, setNotes] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function toggle(item) {
    setSelected(prev => prev.includes(item)
      ? prev.filter(x => x !== item)
      : [...prev, item]);
    setSubmitted(false);
  }

  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">PATIENT HEALTH</p><h1>Symptom Checker</h1>
        <p className="muted">Record symptoms to prepare for a healthcare consultation.</p></div></div>

      <div className="notice-box"><Info size={20} /><p>This tool records symptoms; it does not diagnose illnesses. Seek medical care for concerning symptoms.</p></div>

      <div className="panel form-panel">
        <div className="section-title"><Stethoscope size={22}/><h3>How are you feeling today?</h3></div>
        <p className="muted">Select all symptoms you are experiencing.</p>

        <div className="symptom-grid">
          {symptomsList.map(item => (
            <button key={item} onClick={() => toggle(item)}
              className={`symptom-chip ${selected.includes(item) ? "chosen" : ""}`}>
              {selected.includes(item) ? "✓ " : "+ "}{item}
            </button>
          ))}
        </div>

        <label className="field-label">How long have you experienced these symptoms?</label>
        <select value={duration} onChange={e => setDuration(e.target.value)}>
          <option>Today</option><option>1 day</option><option>2–3 days</option>
          <option>4–7 days</option><option>More than a week</option>
        </select>

        <label className="field-label">Additional notes</label>
        <textarea rows="4" value={notes} onChange={e => setNotes(e.target.value)}
          placeholder="Describe any additional details you want your doctor to know..." />

        <button className="primary-btn" onClick={() => setSubmitted(true)}>Save Symptom Record</button>

        {submitted && <div className="result-box"><Stethoscope size={22}/><div>
          <strong>Symptom record saved in this demo</strong>
          <p>Selected: {selected.join(", ") || "No symptoms selected"} · Duration: {duration}</p>
          <p>Notes: {notes || "None"}</p>
        </div></div>}
      </div>
    </>
  );
}