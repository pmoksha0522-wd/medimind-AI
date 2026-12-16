import React from "react";
import { AlertCircle, Phone, Info } from "lucide-react";
import "../styles/Chatbot.css";

export default function ChatbotSafety() {
  return (
    <div className="chatbot-safety-section">
      {/* Main Disclaimer */}
      <div className="safety-banner-large">
        <Info size={24} />
        <div className="safety-content">
          <h2>Important Medical Disclaimer</h2>
          <p>
            MediMind AI is an informational health assistant. The information provided is
            educational only and should not be used as a substitute for professional
            medical advice, diagnosis, or treatment.
          </p>
          <ul>
            <li>
              <strong>Always consult a licensed healthcare provider</strong> before making
              any medical decisions
            </li>
            <li>
              <strong>Do not use this service for emergencies.</strong> Call emergency
              services immediately if experiencing severe symptoms
            </li>
            <li>
              <strong>Do not use as a replacement for professional diagnosis</strong>
            </li>
            <li>
              <strong>Your privacy is protected</strong> - chat data is encrypted and
              secure
            </li>
          </ul>
        </div>
      </div>

      {/* Emergency Contact Information */}
      <div className="emergency-contact-box">
        <div className="emergency-header">
          <AlertCircle size={24} className="emergency-icon" />
          <h3>Emergency? Seek Immediate Help</h3>
        </div>

        <div className="emergency-info">
          <div className="emergency-item">
            <strong>Call Emergency Services:</strong>
            <span className="emergency-number">911 (USA)</span>
            <span className="emergency-number">999 (UK)</span>
            <span className="emergency-number">000 (Australia)</span>
          </div>

          <div className="emergency-item">
            <strong>Symptoms Requiring Emergency Care:</strong>
            <ul>
              <li>Chest pain or pressure</li>
              <li>Difficulty breathing</li>
              <li>Severe allergic reactions</li>
              <li>Loss of consciousness</li>
              <li>Severe bleeding or trauma</li>
              <li>Sudden severe symptoms</li>
            </ul>
          </div>
        </div>
      </div>

      {/* How the AI Works */}
      <div className="how-it-works">
        <h3>How MediMind AI Works</h3>
        <div className="steps">
          <div className="step">
            <div className="step-number">1</div>
            <div>
              <strong>Share Your Concern</strong>
              <p>Describe your symptoms or health question naturally</p>
            </div>
          </div>

          <div className="step">
            <div className="step-number">2</div>
            <div>
              <strong>AI Analysis</strong>
              <p>AI reviews your message and provides educational information</p>
            </div>
          </div>

          <div className="step">
            <div className="step-number">3</div>
            <div>
              <strong>Smart Recommendations</strong>
              <p>Get guidance on when to see a doctor or seek emergency care</p>
            </div>
          </div>

          <div className="step">
            <div className="step-number">4</div>
            <div>
              <strong>Doctor Review</strong>
              <p>Serious concerns are flagged for healthcare provider review</p>
            </div>
          </div>
        </div>
      </div>

      {/* Privacy & Security */}
      <div className="privacy-info">
        <h3>Your Privacy & Security</h3>
        <ul>
          <li>✓ All conversations are encrypted and confidential</li>
          <li>✓ Your data is never shared without consent</li>
          <li>✓ Complies with healthcare privacy regulations</li>
          <li>✓ You can delete conversations at any time</li>
          <li>✓ Doctors only see conversations they're authorized for</li>
        </ul>
      </div>
    </div>
  );
}
