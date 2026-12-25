import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Activity, CalendarDays, CheckCircle2, Clock3, FlaskConical, Home, MapPin, Search, XCircle } from "lucide-react";
import "../styles/pathology-lab.css";

const API_URL = "http://localhost:5000/api/lab";
const authConfig = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
const toLocalDateTime = (date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
};
const statusLabel = (status) => ({ booked: "Booked", "sample-collected": "Sample collected", processing: "Processing", ready: "Results ready", cancelled: "Cancelled" }[status] || status);
const TEST_IMAGES = {
  // Complete Blood Count — red blood cells under microscope
  "cbc": {
    src: "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=900&q=80",
    alt: "Red blood cells viewed under a microscope for CBC analysis"
  },
  // Fasting Blood Glucose — glucose meter / diabetes check
  "glucose-fasting": {
    src: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=900&q=80",
    alt: "Blood glucose meter used for fasting glucose test"
  },
  // Lipid Profile — heart health / cholesterol
  "lipid-profile": {
    src: "https://images.unsplash.com/photo-1628771065518-0d82f1938462?auto=format&fit=crop&w=900&q=80",
    alt: "Heart rate monitor showing cardiac health for lipid profile test"
  },
  // Thyroid Profile — throat / neck area
  "thyroid-profile": {
    src: "https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?auto=format&fit=crop&w=900&q=80",
    alt: "Clinician performing a thyroid profile assessment"
  },
  // HbA1c — diabetes long-term blood sugar
  "hba1c": {
    src: "https://images.unsplash.com/photo-1607619056574-7b8d3ee536b2?auto=format&fit=crop&w=900&q=80",
    alt: "Glucometer and blood drop for HbA1c diabetes monitoring test"
  },
  // Urine Routine — laboratory urine sample
  "urine-routine": {
    src: "https://images.unsplash.com/photo-1576671081837-49000212a370?auto=format&fit=crop&w=900&q=80",
    alt: "Urine sample test strips and containers in a clinical laboratory"
  },
  // Liver Function Test — lab vials / liver screening
  "liver-function": {
    src: "https://images.unsplash.com/photo-1582560475093-ba66accbc424?auto=format&fit=crop&w=900&q=80",
    alt: "Blood sample vials arranged for liver function test analysis"
  },
  // Kidney Function Test — renal health imaging
  "kidney-function": {
    src: "https://images.unsplash.com/photo-1530026405186-ed1f139313f8?auto=format&fit=crop&w=900&q=80",
    alt: "Medical imaging scan used for kidney function test assessment"
  },
};

const getTestImage = (test) => {
  if (test.id && TEST_IMAGES[test.id]) return TEST_IMAGES[test.id];
  // Fallback by keyword for any future tests
  const label = `${test.name || ""} ${test.category || ""}`.toLowerCase();
  if (/hba1c|diabet|sugar/.test(label))       return TEST_IMAGES["hba1c"];
  if (/glucose|fasting/.test(label))           return TEST_IMAGES["glucose-fasting"];
  if (/thyroid|tsh|hormone/.test(label))       return TEST_IMAGES["thyroid-profile"];
  if (/kidney|renal|creatinine|urea/.test(label)) return TEST_IMAGES["kidney-function"];
  if (/liver|hepatic|sgot|sgpt/.test(label))   return TEST_IMAGES["liver-function"];
  if (/urine|urinalysis/.test(label))          return TEST_IMAGES["urine-routine"];
  if (/lipid|cholesterol|cardiac|heart/.test(label)) return TEST_IMAGES["lipid-profile"];
  if (/blood|cbc|haem|hemat|hemoglobin/.test(label)) return TEST_IMAGES["cbc"];
  return { src: "https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&w=900&q=80", alt: `Clinical laboratory for ${test.name || "diagnostic testing"}` };
};

export default function PathologyLab() {
  const [tests, setTests] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [collectionType, setCollectionType] = useState("lab");
  const [scheduledAt, setScheduledAt] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [testResponse, bookingResponse] = await Promise.all([
        axios.get(`${API_URL}/tests`, authConfig()),
        axios.get(`${API_URL}/bookings`, authConfig())
      ]);
      setTests(testResponse.data.tests || []);
      setBookings(bookingResponse.data.bookings || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not load lab services. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const filteredTests = useMemo(() => {
    const term = query.trim().toLowerCase();
    return tests.filter((test) => !term || `${test.name} ${test.category} ${test.preparation}`.toLowerCase().includes(term));
  }, [tests, query]);

  const handleBook = async (event) => {
    event.preventDefault();
    if (!selected) return;
    const confirmed = window.confirm(
      `Confirm your ${selected.name} booking for ₹${selected.price}? Online payment is not available; payment is due at the lab.`
    );
    if (!confirmed) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await axios.post(`${API_URL}/bookings`, { testId: selected.id, collectionType, scheduledAt, notes }, authConfig());
      setMessage(response.data.message || "Test booked successfully.");
      setSelected(null);
      setScheduledAt("");
      setNotes("");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not complete your booking.");
    } finally {
      setSaving(false);
    }
  };

  const cancelBooking = async (booking) => {
    setError("");
    setMessage("");
    try {
      const response = await axios.patch(`${API_URL}/bookings/${booking._id}/cancel`, {}, authConfig());
      setMessage(response.data.message || "Booking cancelled.");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not cancel this booking.");
    }
  };

  const addResult = async (booking, file) => {
    if (!file) return;
    setError("");
    setMessage("");
    const formData = new FormData();
    formData.append("file", file);
    try {
      const response = await axios.post(`${API_URL}/bookings/${booking._id}/report`, formData, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      setMessage(response.data.message || "Lab result added to Medical Reports.");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not add this lab result.");
    }
  };

  return (
    <div className="pathology-page">
      <header className="lab-hero-banner">
        <img
          className="lab-hero-banner-img"
          src="https://images.unsplash.com/photo-1631549916768-4119b2e5f926?auto=format&fit=crop&w=1400&q=80"
          alt="Laboratory technician analysing samples in a modern pathology lab"
          loading="eager"
        />
        <div className="lab-hero-banner-overlay" />
        <div className="lab-hero-banner-content">
          <div className="lab-hero-icon"><FlaskConical size={28} /></div>
          <div>
            <p className="lab-eyebrow">CARE, MADE EASIER</p>
            <h1>Pathology Lab</h1>
            <p>Browse common tests, book a collection, and keep track of your lab visits.</p>
          </div>
        </div>
        <div className="lab-trust-strip">
          <div className="lab-trust-item">
            <img src="https://images.unsplash.com/photo-1530026186672-2cd00ffc50fe?auto=format&fit=crop&w=120&h=120&q=80" alt="Blood test tubes" />
            <span>100+ tests available</span>
          </div>
          <div className="lab-trust-divider" />
          <div className="lab-trust-item">
            <img src="https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?auto=format&fit=crop&w=120&h=120&q=80" alt="Home sample collection" />
            <span>Home collection</span>
          </div>
          <div className="lab-trust-divider" />
          <div className="lab-trust-item">
            <img src="https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=120&h=120&q=80" alt="Digital lab reports" />
            <span>Digital reports</span>
          </div>
          <div className="lab-trust-divider" />
          <div className="lab-trust-item">
            <img src="https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=120&h=120&q=80" alt="Certified pathologists" />
            <span>Certified pathologists</span>
          </div>
        </div>
      </header>

      {error && <div className="lab-alert lab-alert-error" role="alert">{error}</div>}
      {message && <div className="lab-alert lab-alert-success" role="status">{message}</div>}

      <section className="lab-section">
        <div className="lab-section-heading"><div><h2>Available tests</h2><p>Prices are shown in INR. Confirm preparation with your clinician or lab.</p></div></div>
        <label className="lab-search"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tests or categories" aria-label="Search lab tests" /></label>
        {loading ? <div className="lab-loading"><Activity size={20} /> Loading lab services…</div> : (
          <div className="lab-test-grid">
            {filteredTests.map((test) => <article className="lab-test-card" key={test.id}>
              <div className="lab-test-image"><img src={getTestImage(test).src} alt={getTestImage(test).alt} loading="lazy" /><span className="lab-test-image-mark" aria-hidden="true"><FlaskConical size={19} /></span></div>
              <div className="lab-test-top"><span className="lab-category">{test.category}</span><span className="lab-price">₹{test.price}</span></div>
              <h3>{test.name}</h3><p className="lab-preparation">{test.preparation}</p>
              <button className="lab-primary-button" onClick={() => { setSelected(test); setError(""); }}>Book this test</button>
            </article>)}
            {!filteredTests.length && <p className="lab-empty">No tests match that search.</p>}
          </div>
        )}
      </section>

      <section className="lab-section lab-bookings-section">
        <div className="lab-section-heading"><div><h2>Your bookings</h2><p>Updates from the lab will appear here.</p></div><span className="lab-booking-count">{bookings.length} total</span></div>
        {!loading && bookings.length === 0 ? <div className="lab-empty-card"><FlaskConical size={26} /><div><strong>No lab bookings yet</strong><p>Choose a test above to schedule your first visit.</p></div></div> : <div className="lab-booking-list">
          {bookings.map((booking) => <article className="lab-booking-card" key={booking._id}>
            <div className="lab-booking-icon"><Activity size={20} /></div><div className="lab-booking-main"><h3>{booking.testName}</h3><p><CalendarDays size={15} />{new Date(booking.scheduledAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</p><p>{booking.collectionType === "home" ? <><Home size={15} />Home collection</> : <><MapPin size={15} />Visit the lab</>} <span>· ₹{booking.price}</span></p></div>
            <div className={`lab-status lab-status-${booking.status}`}><span />{statusLabel(booking.status)}</div>
            {booking.status === "booked" && new Date(booking.scheduledAt) > new Date() && <button className="lab-cancel-button" onClick={() => cancelBooking(booking)} aria-label={`Cancel ${booking.testName} booking`}><XCircle size={17} /> Cancel</button>}
            {booking.reportAdded ? <span className="lab-report-linked"><CheckCircle2 size={16} /> In Medical Reports</span> : booking.status !== "cancelled" && <label className="lab-result-upload">Add result<input type="file" accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png" onChange={(event) => { addResult(booking, event.target.files?.[0]); event.target.value = ""; }} /></label>}
          </article>)}
        </div>}
      </section>

      {selected && <div className="lab-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
        <section className="lab-modal" role="dialog" aria-modal="true" aria-labelledby="lab-modal-title">
          <button type="button" className="lab-modal-close" onClick={() => setSelected(null)} aria-label="Close booking form">×</button>
          <p className="lab-eyebrow">NEW BOOKING</p><h2 id="lab-modal-title">{selected.name}</h2><p className="lab-modal-price">₹{selected.price} <span>· {selected.preparation}</span></p>
          <form onSubmit={handleBook}>
            <label className="lab-field-label">Collection option</label>
            <div className="lab-collection-options"><button type="button" className={collectionType === "lab" ? "selected" : ""} onClick={() => setCollectionType("lab")}><MapPin size={17} /> Visit lab</button><button type="button" className={collectionType === "home" ? "selected" : ""} onClick={() => setCollectionType("home")}><Home size={17} /> Home collection</button></div>
            <label className="lab-field-label" htmlFor="lab-schedule">Preferred date and time</label>
            <div className="lab-input-wrap"><Clock3 size={17} /><input id="lab-schedule" type="datetime-local" min={toLocalDateTime(new Date(Date.now() + 60000))} required value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} /></div>
            <label className="lab-field-label" htmlFor="lab-notes">Note for the lab <span>(optional)</span></label><textarea id="lab-notes" maxLength={500} rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Anything the lab should know?" />
            <button className="lab-primary-button lab-submit" disabled={saving}>{saving ? "Booking…" : "Confirm booking"}</button>
          </form>
        </section>
      </div>}
      <footer className="lab-footnote"><CheckCircle2 size={16} /> Lab test results should be reviewed with a qualified clinician. <XCircle size={16} className="lab-footnote-hidden" /></footer>
    </div>
  );
}
