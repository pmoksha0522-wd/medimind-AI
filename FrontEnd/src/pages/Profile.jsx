import { useState } from "react";
import { UserRound, Save } from "lucide-react";

export default function Profile() {
  const [profile, setProfile] = useState({
    name:"Moksha Patel", email:"moksha@example.com",
    phone:"", age:"", gender:"", blood:"", height:"", weight:""
  });
  const [saved,setSaved] = useState(false);

  function update(e) {
    setProfile({...profile,[e.target.name]:e.target.value});
    setSaved(false);
  }

  function submit(e) {
    e.preventDefault();
    setSaved(true);
  }

  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">PERSONAL INFORMATION</p><h1>My Health Profile</h1>
        <p className="muted">Manage your basic profile and health information.</p></div></div>

      <div className="panel profile-panel">
        <div className="profile-header"><div className="profile-avatar"><UserRound size={35}/></div>
          <div><h3>{profile.name}</h3><p className="muted">Patient Profile</p></div></div>

        <form className="form-grid" onSubmit={submit}>
          <label>Full Name<input name="name" value={profile.name} onChange={update} required/></label>
          <label>Email Address<input type="email" name="email" value={profile.email} onChange={update} required/></label>
          <label>Phone Number<input name="phone" value={profile.phone} onChange={update} placeholder="Enter phone number"/></label>
          <label>Age<input type="number" name="age" value={profile.age} onChange={update} placeholder="Enter age"/></label>
          <label>Gender<select name="gender" value={profile.gender} onChange={update}><option value="">Select</option><option>Female</option><option>Male</option><option>Other</option><option>Prefer not to say</option></select></label>
          <label>Blood Group<select name="blood" value={profile.blood} onChange={update}><option value="">Select</option>{["A+","A-","B+","B-","AB+","AB-","O+","O-"].map(x=><option key={x}>{x}</option>)}</select></label>
          <label>Height (cm)<input type="number" name="height" value={profile.height} onChange={update} placeholder="e.g. 165"/></label>
          <label>Weight (kg)<input type="number" name="weight" value={profile.weight} onChange={update} placeholder="e.g. 60"/></label>
          <button className="primary-btn full-width" type="submit"><Save size={18}/> Save Profile</button>
        </form>
        {saved && <div className="success-message">Profile updated in this demo session.</div>}
      </div>
    </>
  );
}