import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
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
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import DimensionalField from "@/components/ui/dimensional-field";
import "../styles/auth.css";
import "../styles/dimensional-auth.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const location = useLocation();
  const [form, setForm] = useState({
    email: location.state?.email || "",
    password: "",
  });
  const [role, setRole] = useState(location.state?.role || "patient");
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(location.state?.authMessage || "");
  const [loading, setLoading] = useState(false);
  const successMessage = location.state?.successMessage || "";
  const { login } = useAuth();
  const navigate = useNavigate();

  const validate = () => {
    const nextErrors = {};
    const trimmedEmail = form.email.trim();
    if (!trimmedEmail) {
      nextErrors.email = "Email address is required.";
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = "Please enter a valid email address.";
    }
    if (!form.password) {
      nextErrors.password = "Password is required.";
    }
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    if (!validate()) return;

    setLoading(true);
    try {
      const res = await axios.post("http://localhost:5000/api/auth/login", {
        email: form.email.trim(),
        password: form.password,
      });

      if (res.data.success !== false && res.data.tempToken) {
        navigate("/verify", {
          state: {
            tempToken: res.data.tempToken,
            userId: res.data.userId,
            userData: res.data.user,
            expiresAt: res.data.expiresAt,
            code: res.data.code,
            requiresVerification: res.data.requiresVerification
          },
          replace: true
        });
      } else {
        setError("Login response invalid");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to sign in. Please check your credentials and try again."
      );
    } finally {
      setLoading(false);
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
              MediMind Intelligence Core
            </div>
            <h2 className="mm-dim-heading">
              Precision care,{" "}
              <span className="mm-dim-gradient-text">engineered</span> around
              you.
            </h2>
            <p className="mm-dim-copy">
              Access AI-assisted health insights, secure consultations, and
              your complete care timeline in one immersive workspace.
            </p>
            <ul className="mm-dim-feature-list">
              <li>
                <span className="mm-dim-feature-icon">
                  <Activity size={17} />
                </span>
                <div className="mm-dim-feature-text">
                  <strong>AI health prediction</strong>
                  <span>Personalized screening and symptom analysis</span>
                </div>
              </li>
              <li>
                <span className="mm-dim-feature-icon">
                  <Stethoscope size={17} />
                </span>
                <div className="mm-dim-feature-text">
                  <strong>Connected consultations</strong>
                  <span>Book doctors and keep your records in one place</span>
                </div>
              </li>
              <li>
                <span className="mm-dim-feature-icon">
                  <ShieldCheck size={17} />
                </span>
                <div className="mm-dim-feature-text">
                  <strong>Privacy-first workspace</strong>
                  <span>Your health information stays protected</span>
                </div>
              </li>
            </ul>
          </section>

          <section className="mm-dim-panel mm-dim-panel-login">
            <div className="mm-auth-card mm-dim-card">
              <div className="mm-auth-brand">
                <span className="mm-auth-brand-icon">
                  <HeartPulse size={22} />
                </span>
                <span className="mm-auth-brand-name">
                  MediMind<span> AI</span>
                </span>
              </div>

              <header className="mm-auth-header">
                <h1>Welcome back</h1>
                <p>Log in to book consultations and manage your health.</p>
              </header>

              {successMessage && (
                <div className="mm-auth-alert mm-auth-alert-success" role="status">
                  <ShieldCheck size={17} />
                  <span>{successMessage}</span>
                </div>
              )}

              <div
                className="mm-auth-role-row"
                role="group"
                aria-label="Select account role"
              >
                <button
                  className={`mm-role-option ${role === "patient" ? "active" : ""}`}
                  onClick={() => setRole("patient")}
                  aria-pressed={role === "patient"}
                  disabled={loading}
                  type="button"
                >
                  <UserRound size={15} />
                  <span>Patient</span>
                </button>
                <button
                  className={`mm-role-option ${role === "doctor" ? "active" : ""}`}
                  onClick={() => setRole("doctor")}
                  aria-pressed={role === "doctor"}
                  disabled={loading}
                  type="button"
                >
                  <Stethoscope size={15} />
                  <span>Doctor</span>
                </button>
                <button
                  className={`mm-role-option ${role === "admin" ? "active" : ""}`}
                  onClick={() => setRole("admin")}
                  aria-pressed={role === "admin"}
                  disabled={loading}
                  type="button"
                >
                  <ShieldCheck size={15} />
                  <span>Admin</span>
                </button>
              </div>

              <form onSubmit={handleLogin} className="mm-auth-form" noValidate>
                {error && (
                  <div className="mm-auth-alert mm-auth-alert-error" role="alert">
                    <AlertCircle size={17} />
                    <span>{error}</span>
                  </div>
                )}

                <div className="mm-auth-field">
                  <label className="mm-auth-label" htmlFor="login-email">
                    Email
                  </label>
                  <div className="mm-auth-input-wrap">
                    <span className="mm-auth-input-icon" aria-hidden="true">
                      <Mail size={17} />
                    </span>
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      placeholder="ex.: John@gmail.com"
                      value={form.email}
                      onChange={(e) =>
                        setForm({ ...form, email: e.target.value })
                      }
                      disabled={loading}
                      aria-invalid={Boolean(fieldErrors.email)}
                      className="mm-auth-input"
                    />
                  </div>
                  {fieldErrors.email && (
                    <p className="mm-auth-field-error">{fieldErrors.email}</p>
                  )}
                </div>

                <div className="mm-auth-field">
                  <label className="mm-auth-label" htmlFor="login-password">
                    Password
                  </label>
                  <div className="mm-auth-input-wrap">
                    <span className="mm-auth-input-icon" aria-hidden="true">
                      <Lock size={17} />
                    </span>
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Enter Your Password"
                      value={form.password}
                      onChange={(e) =>
                        setForm({ ...form, password: e.target.value })
                      }
                      disabled={loading}
                      aria-invalid={Boolean(fieldErrors.password)}
                      className="mm-auth-input mm-auth-input-with-toggle"
                    />
                    <button
                      type="button"
                      className="mm-auth-toggle-pw"
                      onClick={() => setShowPassword(!showPassword)}
                      disabled={loading}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p className="mm-auth-field-error">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                <div className="mm-login-options">
                  <label className="remember-me">
                    <input type="checkbox" />
                    <span>Remember me</span>
                  </label>
                  <Link to="#forgot" className="forgot-link">
                    Forgot Password?
                  </Link>
                </div>

                <button
                  type="submit"
                  className="mm-auth-submit"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="mm-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In
                      <ArrowRight size={17} />
                    </>
                  )}
                </button>
              </form>

              <div className="mm-auth-footer">
                <p>
                  Don't have an account?{" "}
                  <Link to="/signup">Register Now</Link>
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
