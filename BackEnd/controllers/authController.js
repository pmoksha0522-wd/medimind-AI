
import User from "../models/User.js";
import VerificationCode from "../models/VerificationCode.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";

const createToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role,
      email: String(user.email || "").trim().toLowerCase()
    },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
};

// REGISTER
export const registerUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required"
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters"
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    // Public registration cannot create admin accounts.
    const safeRole = ["patient", "doctor"].includes(role)
      ? role
      : "patient";

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: safeRole
    });

    const token = createToken(user);

    res.status(201).json({
      message: "Registration successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({
      message: "Registration failed",
      error: error.message
    });
  }
};

// LOGIN
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required"
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    // Generate temporary token for verification flow
    const tempToken = jwt.sign(
      {
        id: user._id,
        role: user.role,
        isTemporary: true
      },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );

    // Generate static verification code for testing (4 digits)
    const verificationCode = "1234";
    const codeHash = crypto.createHash("sha256").update(verificationCode).digest("hex");

    // Store verification code in database
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    await VerificationCode.create({
      userId: user._id,
      code: verificationCode,
      codeHash: codeHash,
      expiresAt: expiresAt,
      ipAddress: req.ip || req.connection.remoteAddress
    });

    // Static code - no email sending needed

    res.json({
      success: true,
      message: "Verification code has been generated. Please verify your identity.",
      tempToken: tempToken,
      userId: user._id,
      requiresVerification: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        age: user.age,
        gender: user.gender
      }
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: "Login failed",
      error: error.message
    });
  }
};

// GET LOGGED-IN USER
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.json({ user });
  } catch (error) {
    res.status(500).json({
      message: "Unable to get user",
      error: error.message
    });
  }
};

// GENERATE VERIFICATION CODE
export const generateVerificationCode = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Delete any existing verification codes for this user
    await VerificationCode.deleteMany({ userId });

    // Generate new verification code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const codeHash = crypto.createHash("sha256").update(verificationCode).digest("hex");

    // Store in database
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    const verDoc = await VerificationCode.create({
      userId,
      code: verificationCode,
      codeHash: codeHash,
      expiresAt: expiresAt,
      ipAddress: req.ip || req.connection.remoteAddress
    });

    // Note: In production, this code should be sent via email/SMS
    // For now, we're including it in the response for development
    res.json({
      success: true,
      message: "Verification code generated",
      expiresAt: expiresAt,
      codeLength: 6,
      // Note: Remove this in production - only send via email/SMS
      code: process.env.NODE_ENV === "development" ? verificationCode : undefined,
      devNote: "In production, verification code will be sent via email/SMS"
    });
  } catch (error) {
    console.error("Generate verification code error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to generate verification code",
      error: error.message
    });
  }
};

// VERIFY CODE
export const verifyCode = async (req, res) => {
  try {
    const { code } = req.body;
    const userId = req.user.id;

    if (!code || code.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Verification code is required"
      });
    }

    // Find verification record
    const verRecord = await VerificationCode.findOne({ userId }).select("+codeHash");

    if (!verRecord) {
      return res.status(404).json({
        success: false,
        message: "No verification code found. Please generate a new one."
      });
    }

    // Check expiration
    if (verRecord.expiresAt < new Date()) {
      await VerificationCode.deleteOne({ _id: verRecord._id });
      return res.status(410).json({
        success: false,
        message: "Verification code has expired. Please request a new one.",
        isExpired: true
      });
    }

    // Check attempts
    if (verRecord.attempts >= 5) {
      await VerificationCode.deleteOne({ _id: verRecord._id });
      return res.status(429).json({
        success: false,
        message: "Too many failed attempts. Please request a new code.",
        isLocked: true
      });
    }

    // Verify code
    const codeHash = crypto.createHash("sha256").update(code.trim()).digest("hex");

    if (codeHash !== verRecord.codeHash) {
      // Increment attempts
      verRecord.attempts += 1;
      verRecord.lastAttemptAt = new Date();
      await verRecord.save();

      return res.status(401).json({
        success: false,
        message: "Invalid verification code",
        attemptsRemaining: 5 - verRecord.attempts
      });
    }

    // Code is valid
    verRecord.isUsed = true;
    verRecord.verifiedAt = new Date();
    await verRecord.save();

    // Update user verification status
    const user = await User.findByIdAndUpdate(
      userId,
      {
        isVerified: true,
        lastVerificationAt: new Date(),
        verificationAttempts: 0
      },
      { new: true }
    ).select("-password");

    // Create permanent token
    const token = createToken(user);

    res.json({
      success: true,
      message: "Verification successful. Welcome!",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        age: user.age,
        gender: user.gender,
        isVerified: user.isVerified
      }
    });
  } catch (error) {
    console.error("Verify code error:", error);
    res.status(500).json({
      success: false,
      message: "Verification failed",
      error: error.message
    });
  }
};

// RESEND VERIFICATION CODE
export const resendVerificationCode = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Check rate limiting - can't request more than 3 times per hour
    const recentCode = await VerificationCode.findOne({
      userId,
      createdAt: { $gt: new Date(Date.now() - 3600000) }
    });

    if (recentCode && recentCode.attempts === 0) {
      // Count how many codes generated in last hour
      const codeCount = await VerificationCode.countDocuments({
        userId,
        createdAt: { $gt: new Date(Date.now() - 3600000) }
      });

      if (codeCount >= 3) {
        return res.status(429).json({
          success: false,
          message: "Too many resend requests. Please try again later.",
          retryAfter: 3600
        });
      }
    }

    // Delete previous code
    await VerificationCode.deleteMany({ userId });

    // Generate new code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const codeHash = crypto.createHash("sha256").update(verificationCode).digest("hex");

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    await VerificationCode.create({
      userId,
      code: verificationCode,
      codeHash: codeHash,
      expiresAt: expiresAt,
      ipAddress: req.ip || req.connection.remoteAddress
    });

    res.json({
      success: true,
      message: "New verification code sent",
      expiresAt: expiresAt,
      code: process.env.NODE_ENV === "development" ? verificationCode : undefined,
      devNote: "In production, verification code will be sent via email/SMS"
    });
  } catch (error) {
    console.error("Resend verification code error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to resend verification code",
      error: error.message
    });
  }
};

