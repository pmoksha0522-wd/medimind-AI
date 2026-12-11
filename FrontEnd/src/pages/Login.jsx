import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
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
  Calendar,
} from "lucide-react";
import AuroraFlow from "@/components/ui/aurora-flow";
import { useAuth } from "../context/AuthContext";
import "../styles/auth.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const location = useLocation();
  const [form, setForm] = useState({
    email: location.state?.email || "",
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [bookAppointmentRedirect, setBookAppointmentRedirect] = useState(false);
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

      // Backend returns { message, token, user }
      if (res.data.success !== false && res.data.token && res.data.user) {
        login({
          token: res.data.token,
          user: res.data.user
        });
        
        // Redirect to book appointment if coming from that intent
        if (bookAppointmentRedirect) {
          setTimeout(() => {
            navigate("/consultation-services", { replace: true });
          }, 100);
        } else {
          setTimeout(() => {
            navigate("/", { replace: true });
          }, 100);
        }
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

  const handleBookAppointmentClick = async () => {
    if (!form.email.trim() || !form.password) {
      alert("Please enter your email and password first");
      return;
    }
    setBookAppointmentRedirect(true);
    setError("");
    setLoading(true);

    try {
      const res = await axios.post("http://localhost:5000/api/auth/login", {
        email: form.email.trim(),
        password: form.password,
      });

      // Backend returns { message, token, user }
      if (res.data.success !== false && res.data.token && res.data.user) {
        login({
          token: res.data.token,
          user: res.data.user
        });
        setTimeout(() => {
          navigate("/consultation-services", { replace: true });
        }, 100);
      } else {
        setError("Login response invalid");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to sign in. Please check your credentials and try again."
      );
      setBookAppointmentRedirect(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mm-auth-page">
      <div className="mm-auth-bg-layer" aria-hidden="true">
        <AuroraFlow preset="medimind" className="mm-auth-aurora" />
        <div className="mm-auth-vignette" />
      </div>

      <main className="mm-auth-shell">
        <Link to="/" className="mm-auth-back-link">
          <ArrowLeft size={15} />
          Back to Home
        </Link>

        <section className="mm-auth-card" aria-labelledby="login-heading">
          <div className="mm-auth-brand">
            <span className="mm-auth-brand-icon">
              <HeartPulse size={22} />
            </span>
            <span className="mm-auth-brand-name">
              MediMind<span> AI</span>
            </span>
          </div>

          <header className="mm-auth-header">
            <h1 id="login-heading">Welcome Back</h1>
            <p>Your smarter healthcare journey continues here.</p>
          </header>

          {successMessage && !error && (
            <div className="mm-auth-alert mm-auth-alert-success" role="status">
              <CheckCircle2 size={17} />
              <span>{successMessage}</span>
            </div>
          )}

          {error && (
            <div className="mm-auth-alert mm-auth-alert-error" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}

          <form className="mm-auth-form" onSubmit={handleLogin} noValidate>
            <div className="mm-auth-field">
              <label className="mm-auth-label" htmlFor="login-email">
                Email Address
              </label>
              <div className="mm-auth-input-wrap">
                <span className="mm-auth-input-icon" aria-hidden="true">
                  <Mail size={17} />
                </span>
                <input
                  id="login-email"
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
              <label className="mm-auth-label" htmlFor="login-password">
                Password
              </label>
              <div className="mm-auth-input-wrap">
                <span className="mm-auth-input-icon" aria-hidden="true">
                  <Lock size={17} />
                </span>
                <input
                  id="login-password"
                  className="mm-auth-input mm-auth-input-with-toggle"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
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
              {fieldErrors.password && (
                <p className="mm-auth-field-error">{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              className="mm-auth-submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="mm-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  Sign In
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
                <h3>Ready to Book an Appointment?</h3>
                <p>Connect with healthcare professionals</p>
              </div>
              <button
                type="button"
                className="mm-auth-promo-btn"
                onClick={handleBookAppointmentClick}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 size={14} className="mm-spin" />
                    Signing In...
                  </>
                ) : (
                  <>
                    Sign In & Book
                    <ArrowRight size={14} />
                  </>
                )}
              </button>
            </div>
          </div>

          <p className="mm-auth-footer">
            Don't have an account?
            <Link to="/signup">Create Account</Link>
          </p>
        </section>
      </main>
    </div>
  );
}
