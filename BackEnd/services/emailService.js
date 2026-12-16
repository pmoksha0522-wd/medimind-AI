import nodemailer from "nodemailer";

// Create transporter with SMTP configuration
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: process.env.SMTP_PORT || 587,
    secure: process.env.SMTP_SECURE === "true" || false, // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD
    }
  });
};

// Send verification code email
export const sendVerificationEmail = async (email, code, userName = "User") => {
  try {
    const transporter = createTransporter();

    const mailOptions = {
      from: `"${process.env.EMAIL_FROM_NAME || "MediMind AI"}" <${process.env.SMTP_USER}>`,
      to: email,
      subject: "Your MediMind AI Verification Code",
      html: generateVerificationEmailHTML(code, userName)
    };

    const result = await transporter.sendMail(mailOptions);
    console.log("Email sent successfully:", result.messageId);
    return {
      success: true,
      messageId: result.messageId
    };
  } catch (error) {
    console.error("Error sending verification email:", error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Generate HTML email template
const generateVerificationEmailHTML = (code, userName) => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }

          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            background-color: #f5f7fa;
            line-height: 1.6;
            color: #333;
          }

          .email-container {
            max-width: 600px;
            margin: 20px auto;
            background-color: #ffffff;
            border-radius: 12px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.07);
            overflow: hidden;
          }

          .email-header {
            background: linear-gradient(135deg, #14b8a6 0%, #67e8f9 100%);
            padding: 30px;
            text-align: center;
            color: white;
          }

          .email-header h1 {
            font-size: 28px;
            margin-bottom: 8px;
            font-weight: 700;
          }

          .email-header p {
            font-size: 14px;
            opacity: 0.95;
            font-weight: 500;
          }

          .email-body {
            padding: 40px 30px;
          }

          .greeting {
            font-size: 16px;
            margin-bottom: 20px;
            color: #1f2937;
          }

          .greeting strong {
            color: #14b8a6;
          }

          .description {
            font-size: 14px;
            color: #6b7280;
            margin-bottom: 30px;
            line-height: 1.8;
          }

          .code-section {
            background-color: #f0fdf4;
            border: 2px solid #14b8a6;
            border-radius: 10px;
            padding: 25px;
            text-align: center;
            margin-bottom: 30px;
          }

          .code-label {
            font-size: 12px;
            font-weight: 700;
            color: #059669;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin-bottom: 12px;
          }

          .verification-code {
            font-size: 36px;
            font-weight: 700;
            color: #14b8a6;
            letter-spacing: 8px;
            font-family: "Monaco", "Courier New", monospace;
            word-break: break-all;
          }

          .code-info {
            font-size: 12px;
            color: #6b7280;
            margin-top: 15px;
            font-style: italic;
          }

          .warning {
            background-color: #fef3c7;
            border-left: 4px solid #f59e0b;
            padding: 15px;
            margin-bottom: 20px;
            border-radius: 4px;
            font-size: 13px;
            color: #92400e;
          }

          .warning strong {
            color: #d97706;
          }

          .footer-text {
            font-size: 13px;
            color: #9ca3af;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            text-align: center;
          }

          .footer-text a {
            color: #14b8a6;
            text-decoration: none;
            font-weight: 600;
          }

          .footer-text a:hover {
            text-decoration: underline;
          }

          .security-note {
            background-color: #eff6ff;
            border-left: 4px solid #3b82f6;
            padding: 12px 15px;
            margin-top: 20px;
            border-radius: 4px;
            font-size: 12px;
            color: #1e40af;
            line-height: 1.6;
          }

          .security-note strong {
            color: #1e3a8a;
          }

          .email-footer {
            background-color: #f9fafb;
            padding: 20px 30px;
            border-top: 1px solid #e5e7eb;
            text-align: center;
            font-size: 11px;
            color: #9ca3af;
          }

          .social-links {
            margin-top: 15px;
          }

          .social-links a {
            display: inline-block;
            margin: 0 8px;
            color: #14b8a6;
            text-decoration: none;
            font-weight: 500;
          }

          @media (max-width: 600px) {
            .email-container {
              margin: 0;
              border-radius: 0;
            }

            .email-header {
              padding: 20px;
            }

            .email-header h1 {
              font-size: 22px;
            }

            .email-body {
              padding: 20px 20px;
            }

            .code-section {
              padding: 20px;
            }

            .verification-code {
              font-size: 28px;
              letter-spacing: 6px;
            }
          }
        </style>
      </head>
      <body>
        <div class="email-container">
          <!-- Header -->
          <div class="email-header">
            <h1>🏥 MediMind AI</h1>
            <p>Your Smarter Healthcare Journey</p>
          </div>

          <!-- Body -->
          <div class="email-body">
            <p class="greeting">Hello <strong>${userName}</strong>,</p>

            <p class="description">
              We received a login request for your MediMind AI account. To verify your identity and secure your account, please use the verification code below.
            </p>

            <!-- Verification Code -->
            <div class="code-section">
              <div class="code-label">Your Verification Code</div>
              <div class="verification-code">${code}</div>
              <div class="code-info">Valid for 5 minutes</div>
            </div>

            <!-- Security Warning -->
            <div class="warning">
              <strong>⚠️ Security Notice:</strong> Never share this code with anyone. MediMind AI staff will never ask for your verification code.
            </div>

            <!-- Instructions -->
            <div class="description">
              <strong>How to use this code:</strong>
              <ul style="margin-left: 20px; margin-top: 10px; line-height: 1.8;">
                <li>Enter the verification code on the verification page</li>
                <li>This code is valid for <strong>5 minutes</strong></li>
                <li>If you didn't request this code, please ignore this email</li>
                <li>You can attempt up to <strong>5 times</strong> before the code expires</li>
              </ul>
            </div>

            <!-- Security Info -->
            <div class="security-note">
              <strong>🔒 Security Tip:</strong> Always ensure you're accessing MediMind AI through the official website or mobile app. Be cautious of phishing attempts.
            </div>
          </div>

          <!-- Footer -->
          <div class="email-footer">
            <p>
              © 2024 MediMind AI. All rights reserved.<br>
              <a href="https://medimind-ai.com" style="color: #14b8a6; text-decoration: none;">Visit our website</a>
            </p>
            <div class="social-links">
              <a href="https://medimind-ai.com/support">Support</a> |
              <a href="https://medimind-ai.com/privacy">Privacy Policy</a> |
              <a href="https://medimind-ai.com/terms">Terms of Service</a>
            </div>
            <p style="margin-top: 15px; font-size: 10px; color: #d1d5db;">
              This is an automated email. Please do not reply directly to this address.
            </p>
          </div>
        </div>
      </body>
    </html>
  `;
};

// Send welcome email (optional)
export const sendWelcomeEmail = async (email, userName = "User") => {
  try {
    const transporter = createTransporter();

    const mailOptions = {
      from: `"${process.env.EMAIL_FROM_NAME || "MediMind AI"}" <${process.env.SMTP_USER}>`,
      to: email,
      subject: "Welcome to MediMind AI - Your Healthcare Companion",
      html: generateWelcomeEmailHTML(userName)
    };

    const result = await transporter.sendMail(mailOptions);
    console.log("Welcome email sent successfully:", result.messageId);
    return {
      success: true,
      messageId: result.messageId
    };
  } catch (error) {
    console.error("Error sending welcome email:", error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Generate welcome email HTML
const generateWelcomeEmailHTML = (userName) => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background-color: #f5f7fa;
            color: #333;
          }
          .container {
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 12px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.07);
          }
          .header {
            background: linear-gradient(135deg, #14b8a6 0%, #67e8f9 100%);
            padding: 30px;
            text-align: center;
            color: white;
          }
          .content {
            padding: 40px 30px;
          }
          .footer {
            text-align: center;
            padding: 20px;
            border-top: 1px solid #e5e7eb;
            font-size: 12px;
            color: #9ca3af;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Welcome to MediMind AI</h1>
          </div>
          <div class="content">
            <p>Hello ${userName},</p>
            <p>Welcome to MediMind AI! Your account has been successfully verified.</p>
            <p>You can now access all features including:</p>
            <ul>
              <li>💬 AI Health Assistant</li>
              <li>🔍 Symptom Checker</li>
              <li>📅 Appointment Booking</li>
              <li>📊 Health Analytics</li>
              <li>👨‍⚕️ Doctor Consultation</li>
            </ul>
            <p>If you have any questions, feel free to contact our support team.</p>
          </div>
          <div class="footer">
            © 2024 MediMind AI. All rights reserved.
          </div>
        </div>
      </body>
    </html>
  `;
};

export default {
  sendVerificationEmail,
  sendWelcomeEmail
};
