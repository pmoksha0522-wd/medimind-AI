import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Shield,
  Clock
} from "lucide-react";
import AuroraFlow from "@/components/ui/aurora-flow";
import { useAuth } from "../context/AuthContext";
import "../styles/verification.css";

const STATIC_CODE = "1234"; // Static verification code (4 digits)

export default function Verification() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  // Get temp token and user data from location state
  const tempToken = location.state?.tempToken;
  const userId = location.state?.userId;
  const userData = location.state?.userData;

  const [codeInputs, setCodeInputs] = useState(["", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [expiresAt, setExpiresAt] = useState(location.state?.expiresAt || new Date(Date.now() + 5 * 60 * 1000));
  const [timeLeft, setTimeLeft] = useState("5:00");
  const [isExpired, setIsExpired] = useState(false);
  const [attemptsLeft, setAttemptsLeft] = useState(5);

  // Redirect if no temp token
  useEffect(() => {
    if (!tempToken) {
      navigate("/login", { replace: true });
    }
  }, [tempToken, navigate]);

  // Countdown timer
  useEffect(() => {
    if (!expiresAt) return;

    const interval = setInterval(() => {
      const now = new Date();
      const expiry = new Date(expiresAt);
      const diff = expiry - now;

      if (diff <= 0) {
        setIsExpired(true);
        setTimeLeft("0:00");
        clearInterval(interval);
      } else {
        const minutes = Math.floor(diff / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);
        setTimeLeft(`${minutes}:${seconds.toString().padStart(2, "0")}`);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt]);

  const handleCodeInputChange = (index, value) => {
    // Only allow numbers
    const numValue = value.replace(/\D/g, "").slice(0, 1);
    
    const newInputs = [...codeInputs];
    newInputs[index] = numValue;
    setCodeInputs(newInputs);

    // Auto-focus next input
    if (numValue && index < 3) {
      const nextInput = document.getElementById(`code-input-${index + 1}`);
      if (nextInput) nextInput.focus();
    }

    if (error) setError("");
    if (success) setSuccess("");
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !codeInputs[index] && index > 0) {
      const prevInput = document.getElementById(`code-input-${index - 1}`);
      if (prevInput) prevInput.focus();
    }
  };

  const getEnteredCode = () => codeInputs.join("");

  const clearCodeInputs = () => {
    setCodeInputs(["", "", "", ""]);
    document.getElementById("code-input-0")?.focus();
  };

  const handleVerifyCode = async (e) => {
    e?.preventDefault();
    setError("");
    setSuccess("");

    const enteredCode = getEnteredCode();

    if (enteredCode.length !== 4) {
      setError("Please enter all 4 digits");
      return;
    }

    if (isExpired) {
      setError("Verification code has expired. Please try again.");
      return;
    }

    // Check if code matches static code
    if (enteredCode !== STATIC_CODE) {
      const newAttempts = attemptsLeft - 1;
      setAttemptsLeft(newAttempts);
      
      if (newAttempts <= 0) {
        setError("Too many failed attempts. Please try again later.");
      } else {
        setError(`Invalid verification code. Please enter the correct 4-digit code.`);
      }
      
      clearCodeInputs();
      return;
    }

    // Code is correct!
    setSuccess("✓ Verification successful! Redirecting...");
    setLoading(true);

    try {
      const response = await axios.post(
        "http://localhost:5000/api/auth/verify-code",
        { code: enteredCode },
        {
          headers: {
            Authorization: `Bearer ${tempToken}`
          }
        }
      );

      if (response.data.success) {
        // Login with the permanent token
        login({
          token: response.data.token,
          user: response.data.user
        });

        // Redirect to dashboard
        setTimeout(() => {
<<<<<<< HEAD
          navigate(response.data.user?.role === "doctor" ? "/doctor-dashboard" : response.data.user?.role === "admin" ? "/admin-dashboard" : "/", { replace: true });
=======
          navigate("/", { replace: true });
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
        }, 1500);
      } else {
        setSuccess("");
        setError(response.data.message || "Verification failed. Please try again.");
        clearCodeInputs();
        setLoading(false);
      }
    } catch (err) {
      setSuccess("");
      
      if (err.response?.status === 410) {
        setError("Verification code has expired. Please try again.");
        setIsExpired(true);
      } else if (err.response?.status === 429) {
        setError("Too many failed attempts. Please try again later.");
        setAttemptsLeft(0);
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError("Verification failed. Please try again.");
      }
      
      clearCodeInputs();
      setLoading(false);
      console.error("Verify error:", err);
    }
  };

  const handleBackToLogin = () => {
    navigate("/login", { replace: true });
  };

  return (
    <div className="mm-auth-page">
      <div className="mm-auth-bg-layer" aria-hidden="true">
        <AuroraFlow preset="medimind" className="mm-auth-aurora" />
        <div className="mm-auth-vignette" />
      </div>

      <main className="mm-auth-shell">
        <button
          onClick={handleBackToLogin}
          className="mm-auth-back-link"
          type="button"
          aria-label="Back to login"
        >
          <ArrowLeft size={15} />
          Back to Login
        </button>

        <section className="mm-auth-card mm-verification-card" aria-labelledby="verification-heading">
          <div className="mm-verification-icon-wrapper">
            <div className="mm-verification-icon">
              <Shield size={32} />
            </div>
          </div>

          <header className="mm-auth-header mm-verification-header">
            <h1 id="verification-heading">Verify Your Identity</h1>
            <p>Enter the 4-digit verification code</p>
          </header>

          {error && (
            <div className="mm-auth-alert mm-auth-alert-error" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mm-auth-alert mm-auth-alert-success" role="status">
              <CheckCircle2 size={17} />
              <span>{success}</span>
            </div>
          )}

          <form className="mm-verification-form" onSubmit={handleVerifyCode} noValidate>
            {/* Static Code Display */}
            <div className="mm-verification-code-display">
              <p className="mm-verification-code-label">Your Verification Code:</p>
              <div className="mm-verification-static-code">
                {STATIC_CODE}
              </div>
              <p className="mm-verification-code-hint">Use this code to verify</p>
            </div>

            {/* Code Input Boxes - Digit by Digit */}
            <div className="mm-verification-input-section">
              <label className="mm-verification-input-label">Enter the code below:</label>
              <div className="mm-verification-code-boxes">
                {codeInputs.map((digit, index) => (
                  <input
                    key={index}
                    id={`code-input-${index}`}
                    type="text"
                    inputMode="numeric"
                    maxLength="1"
                    value={digit}
                    onChange={(e) => handleCodeInputChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    className="mm-verification-digit-box"
                    placeholder="0"
                    disabled={loading || isExpired}
                    aria-label={`Digit ${index + 1}`}
                  />
                ))}
              </div>
            </div>

            {/* Timer */}
            {!isExpired && (
              <div className="mm-verification-timer">
                <Clock size={14} />
                <span>Code expires in: <strong>{timeLeft}</strong></span>
              </div>
            )}

            {isExpired && (
              <div className="mm-verification-expired">
                <AlertCircle size={14} />
                <span>Verification code has expired</span>
              </div>
            )}

            {/* Attempts left */}
            {attemptsLeft < 5 && attemptsLeft > 0 && (
              <div className="mm-verification-attempts">
                <span>Attempts remaining: <strong>{attemptsLeft}</strong></span>
              </div>
            )}

            <button
              type="submit"
              className="mm-auth-submit"
              disabled={loading || isExpired || getEnteredCode().length !== 4}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="mm-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <CheckCircle2 size={18} />
                  Verify Code
                </>
              )}
            </button>
          </form>

          <div className="mm-verification-footer-info">
            <p className="mm-verification-dev-note">
              💡 Static code for testing: <strong>{STATIC_CODE}</strong>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
