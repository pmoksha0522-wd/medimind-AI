import User from "../models/User.js";
import Appointment from "../models/Appointment.js";
import Notification from "../models/Notification.js";
import bcryptjs from "bcryptjs";

// ============ DASHBOARD STATS ============
export const getDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalPatients = await User.countDocuments({ role: "patient" });
    const totalDoctors = await User.countDocuments({ role: "doctor" });
    const totalAdmins = await User.countDocuments({ role: "admin" });

    const totalAppointments = await Appointment.countDocuments();
    const pendingAppointments = await Appointment.countDocuments({ status: "pending" });
    const confirmedAppointments = await Appointment.countDocuments({ status: "confirmed" });
    const completedAppointments = await Appointment.countDocuments({ status: "completed" });
    const cancelledAppointments = await Appointment.countDocuments({ status: "cancelled" });
    const rejectedAppointments = await Appointment.countDocuments({ status: "rejected" });

    // Active users (logged in recently - assuming isAvailable or lastLogin)
    const activeUsers = await User.countDocuments({ isAvailable: true });

    // Pending doctor approvals - need to track in User model or separate model
    // For now, count doctors with isVerified: false
    const pendingDoctorApprovals = await User.countDocuments({ 
      role: "doctor", 
      isVerified: false 
    });

    // Get recent data for charts
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const appointmentTrends = await Appointment.aggregate([
      {
        $match: {
          appointmentDate: { $gte: thirtyDaysAgo, $lte: new Date() }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$appointmentDate" }
          },
          completed: {
            $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] }
          },
          pending: {
            $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] }
          },
          cancelled: {
            $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const userRegistrationTrends = await User.aggregate([
      {
        $match: {
          createdAt: { $gte: thirtyDaysAgo }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
          },
          patients: {
            $sum: { $cond: [{ $eq: ["$role", "patient"] }, 1, 0] }
          },
          doctors: {
            $sum: { $cond: [{ $eq: ["$role", "doctor"] }, 1, 0] }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Recent registrations
    const recentRegistrations = await User.find()
      .select("name email role createdAt")
      .sort({ createdAt: -1 })
      .limit(5);

    // Recent appointments
    const recentAppointments = await Appointment.find()
      .populate("patient", "name email phone")
      .populate("doctor", "name specialization")
      .select("patient doctor status appointmentDate appointmentTime")
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalPatients,
        totalDoctors,
        totalAdmins,
        totalAppointments,
        pendingAppointments,
        confirmedAppointments,
        completedAppointments,
        cancelledAppointments,
        rejectedAppointments,
        activeUsers,
        pendingDoctorApprovals
      },
      charts: {
        appointmentTrends,
        userRegistrationTrends
      },
      recentRegistrations,
      recentAppointments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ============ USER MANAGEMENT ============
export const getAllUsers = async (req, res) => {
  try {
    const { role, status, search, page = 1, limit = 10 } = req.query;
    let query = {};

    if (role && role !== "all") {
      query.role = role;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } }
      ];
    }

    const skip = (page - 1) * limit;

    const users = await User.find(query)
      .select("-password")
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      users,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const createUser = async (req, res) => {
  try {
    const { name, email, password, role, phone, specialization } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "Required fields: name, email, password, role"
      });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Email already registered"
      });
    }

    const hashedPassword = await bcryptjs.hash(password, 10);

    const newUser = new User({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role,
      phone: phone || "",
      specialization: role === "doctor" ? specialization : null,
      isVerified: true // Admin-created users are pre-verified
    });

    await newUser.save();

    res.status(201).json({
      success: true,
      message: "User created successfully",
      user: newUser
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const updateUser = async (req, res) => {
  try {
    const { name, email, phone, specialization, qualifications, experience } = req.body;

    const user = await User.findByIdAndUpdate(
      req.params.userId,
      {
        name: name || undefined,
        email: email || undefined,
        phone: phone || undefined,
        specialization: specialization || undefined,
        qualifications: qualifications || undefined,
        experience: experience || undefined
      },
      { new: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "User updated successfully",
      user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const deactivateUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    user.isAvailable = !user.isAvailable;
    await user.save();

    res.status(200).json({
      success: true,
      message: `User ${user.isAvailable ? "activated" : "deactivated"} successfully`,
      user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "User deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ============ APPOINTMENT MANAGEMENT ============
export const getAllAppointments = async (req, res) => {
  try {
    const { status, doctor, patient, search, page = 1, limit = 10 } = req.query;
    let query = {};

    if (status && status !== "all") {
      query.status = status;
    }

    if (doctor) {
      query.doctor = doctor;
    }

    if (patient) {
      query.patient = patient;
    }

    if (search) {
      const safeSearch = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const matchingUsers = await User.find({
        role: { $in: ["patient", "doctor"] },
        $or: [
          { name: { $regex: safeSearch, $options: "i" } },
          { email: { $regex: safeSearch, $options: "i" } }
        ]
      }).distinct("_id");
      query.$or = [
        { reason: { $regex: safeSearch, $options: "i" } },
        { patient: { $in: matchingUsers } },
        { doctor: { $in: matchingUsers } },
        { appointmentId: { $regex: safeSearch, $options: "i" } }
      ];
    }

    const skip = (page - 1) * limit;

    const appointments = await Appointment.find(query)
      .populate("patient", "name email phone")
      .populate("doctor", "name specialization")
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ appointmentDate: -1 });

    const total = await Appointment.countDocuments(query);

    res.status(200).json({
      success: true,
      appointments,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const updateAppointment = async (req, res) => {
  try {
    const { status, notes } = req.body;

    const appointment = await Appointment.findByIdAndUpdate(
      req.params.appointmentId,
      {
        status: status || undefined,
        doctorNotes: notes || undefined
      },
      { new: true }
    ).populate("patient doctor");

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Appointment updated successfully",
      appointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const cancelAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findByIdAndUpdate(
      req.params.appointmentId,
      { status: "cancelled" },
      { new: true }
    ).populate("patient doctor");

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Appointment cancelled successfully",
      appointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ============ DOCTOR MANAGEMENT ============
export const getAllDoctors = async (req, res) => {
  try {
    const { specialization, status, search, page = 1, limit = 10 } = req.query;
    let query = { role: "doctor" };

    if (specialization && specialization !== "all") {
      query.specialization = specialization;
    }

    if (status === "approved") {
      query.isVerified = true;
    } else if (status === "pending") {
      query.isVerified = false;
    } else if (status === "active") {
      query.isAvailable = true;
    } else if (status === "inactive") {
      query.isAvailable = false;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } }
      ];
    }

    const skip = (page - 1) * limit;

    const doctors = await User.find(query)
      .select("-password")
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      doctors,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const approveDoctorRegistration = async (req, res) => {
  try {
    const doctor = await User.findByIdAndUpdate(
      req.params.doctorId,
      { isVerified: true },
      { new: true }
    ).select("-password");

    if (!doctor || doctor.role !== "doctor") {
      return res.status(404).json({
        success: false,
        message: "Doctor not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Doctor approved successfully",
      doctor
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const rejectDoctorRegistration = async (req, res) => {
  try {
    const { reason } = req.body;

    const doctor = await User.findByIdAndDelete(req.params.doctorId);

    if (!doctor || doctor.role !== "doctor") {
      return res.status(404).json({
        success: false,
        message: "Doctor not found"
      });
    }

    // Optionally: Create rejection notification
    // Store rejection reason if needed

    res.status(200).json({
      success: true,
      message: "Doctor registration rejected",
      reason: reason || "No reason provided"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const activateDeactivateDoctor = async (req, res) => {
  try {
    const doctor = await User.findById(req.params.doctorId);

    if (!doctor || doctor.role !== "doctor") {
      return res.status(404).json({
        success: false,
        message: "Doctor not found"
      });
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();

    res.status(200).json({
      success: true,
      message: `Doctor ${doctor.isAvailable ? "activated" : "deactivated"} successfully`,
      doctor
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ============ PATIENT MANAGEMENT ============
export const getAllPatients = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 10 } = req.query;
    let query = { role: "patient" };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } }
      ];
    }

    const skip = (page - 1) * limit;

    const patients = await User.find(query)
      .select("-password")
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      patients,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const getPatientHistory = async (req, res) => {
  try {
    const appointments = await Appointment.find({ patient: req.params.patientId })
      .populate("doctor", "name specialization")
      .sort({ appointmentDate: -1 });

    res.status(200).json({
      success: true,
      appointments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ============ REPORTS & ANALYTICS ============
export const getSystemReports = async (req, res) => {
  try {
    const totalRevenue = await Appointment.aggregate([
      {
        $match: { status: "completed" }
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$totalAmount" }
        }
      }
    ]);

    const appointmentCompletionRate = await Appointment.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]);

    const doctorStatistics = await Appointment.aggregate([
      {
        $match: { status: "completed" }
      },
      {
        $group: {
          _id: "$doctor",
          completedAppointments: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "doctorInfo"
        }
      },
      {
        $sort: { completedAppointments: -1 }
      },
      {
        $limit: 10
      }
    ]);

    res.status(200).json({
      success: true,
      reports: {
        totalRevenue: totalRevenue[0]?.total || 0,
        appointmentCompletionRate,
        topDoctors: doctorStatistics
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ============ ACTIVITY LOGS ============
export const getActivityLogs = async (req, res) => {
  try {
    // For now, return placeholder
    // In production, would query AdminActivityLog model
    res.status(200).json({
      success: true,
      logs: []
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const createActivityLog = async (req, res) => {
  try {
    // For now, placeholder
    // In production, would create AdminActivityLog entry
    res.status(201).json({
      success: true,
      message: "Activity logged"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
