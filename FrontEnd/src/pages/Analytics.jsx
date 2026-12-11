import { Activity, HeartPulse, Droplets } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const data = [
  {month:"Jan",weight:68},{month:"Feb",weight:67},{month:"Mar",weight:67.5},
  {month:"Apr",weight:66},{month:"May",weight:65.5},{month:"Jun",weight:65},{month:"jul",weight:63}
];

export default function Analytics() {
  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">YOUR HEALTH JOURNEY</p><h1>Health Analytics</h1>
        <p className="muted">Visualize your health information and recorded trends.</p></div></div>

      <div className="notice-box"><Activity size={20}/><p>Illustrative sample data is displayed below. Replace it with actual verified health records when the backend is connected.</p></div>

      <div className="stats-grid">
        <div className="stat-card"><div className="stat-top"><span>Weight</span><div className="stat-icon green"><Activity/></div></div><h2>65 kg</h2><div className="stat-bottom">Sample value</div></div>
        <div className="stat-card"><div className="stat-top"><span>Blood Pressure</span><div className="stat-icon blue"><HeartPulse/></div></div><h2>120/80</h2><div className="stat-bottom">Sample value · mmHg</div></div>
        <div className="stat-card"><div className="stat-top"><span>Glucose</span><div className="stat-icon orange"><Droplets/></div></div><h2>95</h2><div className="stat-bottom">Sample value · mg/dL</div></div>
      </div>

      <div className="panel chart-panel">
        <h3>Weight Trend</h3><p className="muted">Sample monthly weight data</p>
        <div className="chart-area">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" vertical={false}/>
              <XAxis dataKey="month"/><YAxis domain={["dataMin - 2","dataMax + 2"]}/>
              <Tooltip/><Line type="monotone" dataKey="weight" stroke="#18a889" strokeWidth={3} dot={{r:4}}/>
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  );
}