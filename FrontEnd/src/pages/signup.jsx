import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  HeartPulse,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserRound,
  Calendar,
} from "lucide-react";
import DimensionalField from "@/components/ui/dimensional-field";
import "../styles/auth.css";
import "../styles/dimensional-auth.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getPasswordStrength(password) {
  if (!password) {
    return { score: 0, label: "", tone: "" };
  }
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;

  if (score <= 1) return { score: 1, label: "Weak", tone: "weak" };
  if (score === 2) return { score: 2, label: "Fair", tone: "fair" };
  if (score === 3) return { score: 3, label: "Good", tone: "good" };
  return { score: 4, label: "Strong", tone: "strong" };
}

export default function Signup() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "patient",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [bookAppointmentRedirect, setBookAppointmentRedirect] = useState(false);
  const redirectTimerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const strength = useMemo(
    () => getPasswordStrength(form.password),
    [form.password]
  );

  const validate = () => {
    const nextErrors = {};
    if (!form.name.trim()) {
      nextErrors.name = "Full name is required.";
    }
    const trimmedEmail = form.email.trim();
    if (!trimmedEmail) {
      nextErrors.email = "Email address is required.";
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = "Please enter a valid email address.";
    }
    if (!form.password) {
      nextErrors.password = "Password is required.";
    } else if (form.password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters.";
    }
    if (!form.confirmPassword) {
      nextErrors.confirmPassword = "Please confirm your password.";
    } else if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }
    if (!["patient", "doctor"].includes(form.role)) {
      nextErrors.role = "Please select Patient or Doctor.";
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!validate()) return;

    setLoading(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role === "doctor" ? "doctor" : "patient",
      };

      const res = await axios.post(
        "http://localhost:5000/api/auth/register",
        payload
      );

      setSuccess(
        res.data?.message ||
          "Account created successfully! Redirecting to Sign In..."
      );

      redirectTimerRef.current = window.setTimeout(() => {
        navigate("/login", {
          replace: true,
          state: {
            email: payload.email,
            successMessage: "Account created successfully! Please sign in.",
            bookAppointment: bookAppointmentRedirect,
          },
        });
      }, 900);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to create account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSignUpAndBook = async () => {
    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.password ||
      !form.confirmPassword
    ) {
      alert("Please fill in all fields");
      return;
    }
    setBookAppointmentRedirect(true);
    // Trigger the form submit
    const form_element = document.querySelector(".mm-auth-form");
    if (form_element) {
      form_element.dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true })
      );
    }
  };

  return (
    <div className="mm-auth-page mm-auth-dimensional">
      <div className="mm-auth-bg-layer" aria-hidden="true">
        <DimensionalField className="mm-auth-dimensional-field" />
        <div className="mm-auth-grid-overlay" />
        <div className="mm-auth-noise-overlay" />
        <div className="mm-auth-vignette mm-auth-vignette-dimensional" />
      </div>

      <main className="mm-dim-shell">
        <div className="mm-dim-topbar">
          <Link to="/" className="mm-auth-back-link mm-dim-back-link">
            <ArrowLeft size={15} />
            Back to Home
          </Link>
          <span className="mm-dim-system-status">
            <span className="mm-dim-status-dot" />
            Dimensional Core v4.5
          </span>
        </div>

        <div className="mm-dim-layout">
          <section className="mm-dim-showcase" aria-label="MediMind AI overview">
            <div className="mm-dim-badge">
              <Sparkles size={13} />
              Join the MediMind Network
            </div>
            <h2 className="mm-dim-heading">
              Your health,{" "}
              <span className="mm-dim-gradient-text">intelligently</span>{" "}
              connected.
            </h2>
            <p className="mm-dim-copy">
              Create your secure profile and unlock AI-assisted health
              insights, verified doctors, and a complete care timeline.
            </p>
            <ul className="mm-dim-feature-list">
              <li>
                <span className="mm-dim-feature-icon">
                  <Activity size={17} />
                </span>
                <div className="mm-dim-feature-text">
                  <strong>Personal health intelligence</strong>
                  <span>AI predictions and symptom tracking</span>
                </div>
              </li>
              <li>
                <span className="mm-dim-feature-icon">
                  <Stethoscope size={17} />
                </span>
                <div className="mm-dim-feature-text">
                  <strong>Expert consultations</strong>
                  <span>Connect with doctors and book visits</span>
                </div>
              </li>
              <li>
                <span className="mm-dim-feature-icon">
                  <ShieldCheck size={17} />
                </span>
                <div className="mm-dim-feature-text">
                  <strong>Secure by design</strong>
                  <span>Your medical data stays private</span>
                </div>
              </li>
            </ul>
          </section>

          <section className="mm-dim-panel mm-dim-panel-signup">
            <div
              className="mm-auth-card mm-dim-card mm-dim-card-signup"
              aria-labelledby="signup-heading"
            >
          <div className="mm-auth-brand">
            <span className="mm-auth-brand-icon">
              <HeartPulse size={22} />
            </span>
            <span className="mm-auth-brand-name">
              MediMind<span> AI</span>
            </span>
          </div>

          <header className="mm-auth-header">
            <h1 id="signup-heading">Create Your Account</h1>
            <p>Join MediMind AI and take control of your healthcare journey.</p>
          </header>

          {success && (
            <div className="mm-auth-alert mm-auth-alert-success" role="status">
              <CheckCircle2 size={17} />
              <span>{success}</span>
            </div>
          )}

          {error && (
            <div className="mm-auth-alert mm-auth-alert-error" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}

          <form className="mm-auth-form" onSubmit={handleSignup} noValidate>
            <div className="mm-auth-field">
              <label className="mm-auth-label" htmlFor="signup-name">
                Full Name
              </label>
              <div className="mm-auth-input-wrap">
                <span className="mm-auth-input-icon" aria-hidden="true">
                  <UserRound size={17} />
                </span>
                <input
                  id="signup-name"
                  className="mm-auth-input"
                  type="text"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  aria-invalid={Boolean(fieldErrors.name)}
                  value={form.name}
                  onChange={(e) => {
                    setForm({ ...form, name: e.target.value });
                    if (fieldErrors.name) {
                      setFieldErrors((prev) => ({ ...prev, name: "" }));
                    }
                  }}
                />
              </div>
              {fieldErrors.name && (
                <p className="mm-auth-field-error">{fieldErrors.name}</p>
              )}
            </div>

            <div className="mm-auth-field">
              <label className="mm-auth-label" htmlFor="signup-email">
                Email Address
              </label>
              <div className="mm-auth-input-wrap">
                <span className="mm-auth-input-icon" aria-hidden="true">
                  <Mail size={17} />
                </span>
                <input
                  id="signup-email"
                  className="mm-auth-input"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  aria-invalid={Boolean(fieldErrors.email)}
                  value={form.email}
                  onChange={(e) => {
                    setForm({ ...form, email: e.target.value });
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: "" }));
                    }
                  }}
                />
              </div>
              {fieldErrors.email && (
                <p className="mm-auth-field-error">{fieldErrors.email}</p>
              )}
            </div>

            <div className="mm-auth-field">
              <span className="mm-auth-label" id="role-select-label">
                Account Role
              </span>
              <div
                className="mm-role-grid"
                role="group"
                aria-labelledby="role-select-label"
              >
                <button
                  type="button"
                  className={`mm-role-option ${
                    form.role === "patient" ? "active" : ""
                  }`}
                  aria-pressed={form.role === "patient"}
                  onClick={() => setForm({ ...form, role: "patient" })}
                >
                  <UserRound size={17} />
                  Patient
                </button>
                <button
                  type="button"
                  className={`mm-role-option ${
                    form.role === "doctor" ? "active" : ""
                  }`}
                  aria-pressed={form.role === "doctor"}
                  onClick={() => setForm({ ...form, role: "doctor" })}
                >
                  <Stethoscope size={17} />
                  Doctor
                </button>
              </div>
              {fieldErrors.role && (
                <p className="mm-auth-field-error">{fieldErrors.role}</p>
              )}
            </div>

            <div className="mm-auth-field">
              <label className="mm-auth-label" htmlFor="signup-password">
                Password
              </label>
              <div className="mm-auth-input-wrap">
                <span className="mm-auth-input-icon" aria-hidden="true">
                  <Lock size={17} />
                </span>
                <input
                  id="signup-password"
                  className="mm-auth-input mm-auth-input-with-toggle"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  aria-invalid={Boolean(fieldErrors.password)}
                  value={form.password}
                  onChange={(e) => {
                    setForm({ ...form, password: e.target.value });
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: "" }));
                    }
                  }}
                />
                <button
                  type="button"
                  className="mm-auth-toggle-pw"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>

              {form.password && (
                <div className="mm-pw-strength" aria-live="polite">
                  <div className="mm-pw-bars">
                    {[1, 2, 3, 4].map((step) => (
                      <span
                        key={step}
                        className={`mm-pw-bar ${
                          step <= strength.score ? strength.tone : ""
                        }`}
                      />
                    ))}
                  </div>
                  <div className="mm-pw-meta">
                    <span>Minimum 8 characters</span>
                    <span className={`mm-pw-label-${strength.tone}`}>
                      {strength.label}
                    </span>
                  </div>
                </div>
              )}

              {fieldErrors.password && (
                <p className="mm-auth-field-error">{fieldErrors.password}</p>
              )}
            </div>

            <div className="mm-auth-field">
              <label
                className="mm-auth-label"
                htmlFor="signup-confirm-password"
              >
                Confirm Password
              </label>
              <div className="mm-auth-input-wrap">
                <span className="mm-auth-input-icon" aria-hidden="true">
                  <Lock size={17} />
                </span>
                <input
                  id="signup-confirm-password"
                  className="mm-auth-input mm-auth-input-with-toggle"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  value={form.confirmPassword}
                  onChange={(e) => {
                    setForm({ ...form, confirmPassword: e.target.value });
                    if (fieldErrors.confirmPassword) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        confirmPassword: "",
                      }));
                    }
                  }}
                />
                <button
                  type="button"
                  className="mm-auth-toggle-pw"
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                >
                  {showConfirmPassword ? (
                    <EyeOff size={17} />
                  ) : (
                    <Eye size={17} />
                  )}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p className="mm-auth-field-error">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="mm-auth-submit"
              disabled={loading || Boolean(success)}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="mm-spin" />
                  Creating Account...
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          {/* Book Appointment Section */}
          <div className="mm-auth-promo-section">
            <div className="mm-auth-promo-box">
              <Calendar size={20} />
              <div>
                <h3>Want to Book an Appointment?</h3>
                <p>Get access right after creating your account</p>
              </div>
              <button
                type="button"
                className="mm-auth-promo-btn"
                onClick={handleSignUpAndBook}
                disabled={loading || Boolean(success)}
              >
                {loading ? (
                  <>
                    <Loader2 size={14} className="mm-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    Sign Up & Book
                    <ArrowRight size={14} />
                  </>
                )}
              </button>
            </div>
          </div>

          <p className="mm-auth-footer">
            Already have an account?
            <Link to="/login">Sign In</Link>
          </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
