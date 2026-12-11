import Appointment from "../models/Appointment.js";
import DoctorAvailability from "../models/DoctorAvailability.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";

// Generate unique appointment ID
const generateAppointmentId = () => {
  const prefix = "APT";
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
};

// Get all consultation services
export const getConsultationServices = async (req, res) => {
  try {
    const services = [
      {
        id: 1,
        name: "Standard Consultation",
        description: "General health consultation with a qualified medical professional",
        details: [
          "General health consultation",
          "Common health concerns",
          "Basic medical guidance"
        ],
        icon: "stethoscope"
      },
      {
        id: 2,
        name: "Specialist Consultation",
        description: "Consultation with a specialist doctor for specialized medical concerns",
        details: [
          "Consultation with specialist doctor",
          "Heart, skin, neurological, respiratory concerns",
          "Specialist selection available"
        ],
        icon: "heart"
      },
      {
        id: 3,
        name: "Follow-up Consultation",
        description: "Review of previous consultation and treatment progress",
        details: [
          "Review previous consultation",
          "Discuss treatment progress",
          "Follow-up health guidance"
        ],
        icon: "check-circle"
      },
      {
        id: 4,
        name: "Second Opinion Consultation",
        description: "Get another medical opinion on your health condition",
        details: [
          "Get another medical opinion",
          "Review existing medical reports",
          "Discuss treatment options"
        ],
        icon: "users"
      },
      {
        id: 5,
        name: "Preventive Health Consultation",
        description: "General health assessment and preventive healthcare guidance",
        details: [
          "General health assessment",
          "Preventive healthcare guidance",
          "Lifestyle and wellness consultation"
        ],
        icon: "shield"
      }
    ];

    res.status(200).json({
      success: true,
      services
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get available doctors based on filters
export const getAvailableDoctors = async (req, res) => {
  try {
    const { specialization, consultationType, date, location } = req.query;

    let filter = { role: "doctor", isAvailable: true };

    if (specialization) {
      filter.specialization = { $regex: specialization, $options: "i" };
    }

    let doctors = await User.find(filter)
      .select("name specialization qualifications experience consultationFee rating bio profilePhoto availableServices")
      .lean();

    // Filter by consultation type if needed (only if availableServices is set)
    if (consultationType && doctors.length > 0) {
      doctors = doctors.filter(doc => {
        // If doctor has availableServices, filter by it
        if (doc.availableServices && Array.isArray(doc.availableServices)) {
          return doc.availableServices.includes(consultationType);
        }
        // Otherwise, include all doctors (they can handle any consultation type)
        return true;
      });
    }

    res.status(200).json({
      success: true,
      count: doctors.length,
      doctors: doctors || []
    });
  } catch (error) {
    console.error("Error fetching doctors:", error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get doctor details
export const getDoctorDetails = async (req, res) => {
  try {
    const { doctorId } = req.params;

    const doctor = await User.findOne({
      _id: doctorId,
      role: "doctor"
    }).select("-password");

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found"
      });
    }

    res.status(200).json({
      success: true,
      doctor
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get available time slots for a doctor
export const getAvailableSlots = async (req, res) => {
  try {
    const { doctorId, date, consultationType } = req.query;

    if (!doctorId || !date || !consultationType) {
      return res.status(400).json({
        success: false,
        message: "Doctor ID, date, and consultation type are required"
      });
    }

    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    const nextDate = new Date(targetDate);
    nextDate.setDate(nextDate.getDate() + 1);

    const availability = await DoctorAvailability.findOne({
      doctor: doctorId,
      date: { $gte: targetDate, $lt: nextDate },
      consultationType,
      isAvailable: true
    });

    if (!availability) {
      // Return default time slots if none exist
      const defaultSlots = [
        { startTime: "09:00", endTime: "09:30", isBooked: false },
        { startTime: "10:00", endTime: "10:30", isBooked: false },
        { startTime: "11:00", endTime: "11:30", isBooked: false },
        { startTime: "02:00", endTime: "02:30", isBooked: false },
        { startTime: "03:00", endTime: "03:30", isBooked: false },
        { startTime: "04:00", endTime: "04:30", isBooked: false }
      ];

      return res.status(200).json({
        success: true,
        slots: defaultSlots,
        message: "Default slots available"
      });
    }

    const availableSlots = availability.timeSlots.filter(slot => !slot.isBooked);

    res.status(200).json({
      success: true,
      slots: availableSlots
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Create appointment
export const createAppointment = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      consultationService,
      consultationType,
      bookingFor,
      patientDetails,
      reason,
      symptoms,
      symptomStartDate,
      symptomDuration,
      previousDoctorConsultation,
      previousCondition,
      uploadedDocuments,
      location,
      appointmentDate,
      appointmentTime,
      doctorId,
      consultationFee,
      additionalCharges,
      termsAccepted
    } = req.body;

    // Validation
    if (!termsAccepted) {
      return res.status(400).json({
        success: false,
        message: "You must accept the terms and conditions"
      });
    }

    if (!doctorId || !appointmentDate || !appointmentTime) {
      return res.status(400).json({
        success: false,
        message: "Doctor, appointment date, and time are required"
      });
    }

    // Verify doctor exists
    const doctor = await User.findOne({ _id: doctorId, role: "doctor" });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Selected doctor not found"
      });
    }

    // Check slot availability before booking
    const targetDate = new Date(appointmentDate);
    targetDate.setHours(0, 0, 0, 0);

    const nextDate = new Date(targetDate);
    nextDate.setDate(nextDate.getDate() + 1);

    const availability = await DoctorAvailability.findOne({
      doctor: doctorId,
      date: { $gte: targetDate, $lt: nextDate },
      consultationType
    });

    if (availability) {
      const timeSlot = availability.timeSlots.find(
        slot => slot.startTime === appointmentTime && !slot.isBooked
      );

      if (!timeSlot) {
        return res.status(400).json({
          success: false,
          message: "Selected time slot is not available"
        });
      }
    }

    // Check for existing appointment at same time
    const existingAppointment = await Appointment.findOne({
      doctor: doctorId,
      appointmentDate: { $gte: targetDate, $lt: nextDate },
      appointmentTime,
      status: { $in: ["pending", "confirmed"] }
    });

    if (existingAppointment) {
      return res.status(400).json({
        success: false,
        message: "This time slot is already booked"
      });
    }

    const appointmentId = generateAppointmentId();
    const totalAmount = (consultationFee || 0) + (additionalCharges || 0);

    // Create appointment
    const appointment = new Appointment({
      appointmentId,
      patient: userId,
      doctor: doctorId,
      consultationService,
      consultationType,
      bookingFor,
      patientDetails,
      reason,
      symptoms,
      symptomStartDate,
      symptomDuration,
      previousDoctorConsultation,
      previousCondition,
      uploadedDocuments: uploadedDocuments || [],
      location,
      appointmentDate: new Date(appointmentDate),
      appointmentTime,
      consultationFee: consultationFee || doctor.consultationFee || 0,
      additionalCharges: additionalCharges || 0,
      totalAmount,
      status: "pending",
      termsAccepted: true,
      clinicAddress: doctor.clinicAddress || null
    });

    const savedAppointment = await appointment.save();

    // Update availability if exists
    if (availability) {
      const slotIndex = availability.timeSlots.findIndex(
        slot => slot.startTime === appointmentTime
      );

      if (slotIndex !== -1) {
        availability.timeSlots[slotIndex].isBooked = true;
        availability.timeSlots[slotIndex].appointmentId = savedAppointment._id;
        await availability.save();
      }
    }

    // Create notifications
    // Doctor notification
    const doctorNotification = new Notification({
      recipient: doctorId,
      type: "appointment_request",
      title: "New Appointment Request",
      message: `${patientDetails.name} has requested an appointment for ${consultationService}`,
      relatedAppointment: savedAppointment._id,
      isRead: false
    });
    await doctorNotification.save();

    // Patient notification
    const patientNotification = new Notification({
      recipient: userId,
      type: "appointment_booked",
      title: "Appointment Request Submitted",
      message: `Your appointment request has been submitted. ID: ${appointmentId}`,
      relatedAppointment: savedAppointment._id,
      isRead: false
    });
    await patientNotification.save();

    res.status(201).json({
      success: true,
      message: "Appointment created successfully",
      appointment: savedAppointment,
      appointmentId
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get patient appointments
export const getPatientAppointments = async (req, res) => {
  try {
    const userId = req.user.id;
    const { status } = req.query;

    let filter = { patient: userId };
    if (status) {
      filter.status = status;
    }

    const appointments = await Appointment.find(filter)
      .populate("doctor", "name specialization consultationFee profilePhoto")
      .sort({ appointmentDate: -1 });

    res.status(200).json({
      success: true,
      count: appointments.length,
      appointments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get doctor appointments
export const getDoctorAppointments = async (req, res) => {
  try {
    const userId = req.user.id;
    const { status } = req.query;

    // Verify user is a doctor
    const user = await User.findById(userId);
    if (user.role !== "doctor") {
      return res.status(403).json({
        success: false,
        message: "Only doctors can view their appointments"
      });
    }

    let filter = { doctor: userId };
    if (status) {
      filter.status = status;
    }

    const appointments = await Appointment.find(filter)
      .populate("patient", "name email phone age gender")
      .sort({ appointmentDate: -1 });

    res.status(200).json({
      success: true,
      count: appointments.length,
      appointments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Update appointment status (doctor action)
export const updateAppointmentStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const { appointmentId } = req.params;
    const { status, rejectionReason } = req.body;

    if (!status || !["confirmed", "rejected", "completed", "cancelled"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status"
      });
    }

    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    if (appointment.doctor.toString() !== userId && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Not authorized to update this appointment"
      });
    }

    appointment.status = status;
    if (status === "rejected") {
      appointment.rejectionReason = rejectionReason || "Rejected by doctor";
    }

    const updatedAppointment = await appointment.save();

    // Create notification for patient
    const notificationData = {
      recipient: appointment.patient,
      type: `appointment_${status}`,
      title: `Appointment ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      message: `Your appointment (${appointment.appointmentId}) has been ${status}`,
      relatedAppointment: appointmentId,
      isRead: false
    };

    const notification = new Notification(notificationData);
    await notification.save();

    res.status(200).json({
      success: true,
      message: `Appointment ${status} successfully`,
      appointment: updatedAppointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get appointment details
export const getAppointmentDetails = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const userId = req.user.id;

    const appointment = await Appointment.findById(appointmentId)
      .populate("patient", "name email phone age gender address")
      .populate("doctor", "name specialization experience qualifications consultationFee clinicAddress profilePhoto");

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    // Check authorization
    if (
      appointment.patient._id.toString() !== userId &&
      appointment.doctor._id.toString() !== userId &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to view this appointment"
      });
    }

    res.status(200).json({
      success: true,
      appointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Cancel appointment
export const cancelAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const userId = req.user.id;

    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    if (appointment.patient.toString() !== userId && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Not authorized to cancel this appointment"
      });
    }

    if (["completed", "cancelled"].includes(appointment.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a ${appointment.status} appointment`
      });
    }

    appointment.status = "cancelled";
    const updatedAppointment = await appointment.save();

    // Create notifications
    const doctorNotification = new Notification({
      recipient: appointment.doctor,
      type: "appointment_cancelled",
      title: "Appointment Cancelled",
      message: `Appointment ${appointment.appointmentId} has been cancelled`,
      relatedAppointment: appointmentId,
      isRead: false
    });
    await doctorNotification.save();

    res.status(200).json({
      success: true,
      message: "Appointment cancelled successfully",
      appointment: updatedAppointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Add Doctor Notes & Follow-up
export const addDoctorNotes = async (req, res) => {
  try {
    const userId = req.user.id;
    const { appointmentId } = req.params;
    const { note, isPrivate, followUpRequired, followUpDate, followUpReason } = req.body;

    if (!note) {
      return res.status(400).json({
        success: false,
        message: "Note is required"
      });
    }

    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    // Verify user is the doctor for this appointment
    if (appointment.doctor.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: "Only the assigned doctor can add notes"
      });
    }

    // Add follow-up note
    appointment.followUpNotes.push({
      doctorId: userId,
      note,
      isPrivate: isPrivate || false,
      createdAt: new Date()
    });

    // Update follow-up info if provided
    if (followUpRequired) {
      appointment.followUpRequired = true;
      appointment.followUpDate = followUpDate ? new Date(followUpDate) : null;
      appointment.followUpReason = followUpReason || null;
    }

    const updatedAppointment = await appointment.save();

    // Create notification for patient (if note is not private)
    if (!isPrivate) {
      const notification = new Notification({
        recipient: appointment.patient,
        type: "doctor_note_added",
        title: "Doctor Added Notes",
        message: "Your doctor has added notes to your appointment",
        relatedAppointment: appointmentId,
        isRead: false
      });
      await notification.save();
    }

    res.status(200).json({
      success: true,
      message: "Doctor notes added successfully",
      appointment: updatedAppointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get Follow-up Appointments
export const getFollowUpAppointments = async (req, res) => {
  try {
    const userId = req.user.id;
    const { userRole } = req.query;

    let filter = { followUpRequired: true, followUpDate: { $exists: true, $ne: null } };

    if (userRole === "doctor") {
      filter.doctor = userId;
    } else {
      filter.patient = userId;
    }

    const followUps = await Appointment.find(filter)
      .populate("patient", "name email phone")
      .populate("doctor", "name specialization consultationFee")
      .sort({ followUpDate: 1 });

    res.status(200).json({
      success: true,
      count: followUps.length,
      followUps
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Send Appointment Reminder
export const sendAppointmentReminder = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { reminderType } = req.body;

    const appointment = await Appointment.findById(appointmentId)
      .populate("patient", "email phone name")
      .populate("doctor", "name specialization");

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    const reminderText = `Hi ${appointment.patient.name}, this is a reminder for your appointment with Dr. ${appointment.doctor.name} on ${new Date(appointment.appointmentDate).toLocaleDateString()} at ${appointment.appointmentTime}. Appointment ID: ${appointment.appointmentId}`;

    // TODO: Integrate with email/SMS service
    // For now, we just log and mark as sent
    console.log(`[EMAIL REMINDER] ${appointment.patient.email}: ${reminderText}`);
    console.log(`[SMS REMINDER] ${appointment.patient.phone}: ${reminderText}`);

    appointment.reminderSent = true;
    appointment.reminderSentAt = new Date();
    appointment.reminderType = reminderType || "both";

    const updatedAppointment = await appointment.save();

    // Create notification
    const notification = new Notification({
      recipient: appointment.patient._id,
      type: "appointment_reminder",
      title: "Appointment Reminder",
      message: reminderText,
      relatedAppointment: appointmentId,
      isRead: false
    });
    await notification.save();

    res.status(200).json({
      success: true,
      message: "Reminder sent successfully",
      appointment: updatedAppointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Generate Video Consultation Link
export const generateVideoConsultationLink = async (req, res) => {
  try {
    const userId = req.user.id;
    const { appointmentId } = req.params;
    const { provider } = req.body;

    if (!["zoom", "google-meet", "jitsi", "custom"].includes(provider)) {
      return res.status(400).json({
        success: false,
        message: "Invalid video provider"
      });
    }

    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    // Verify user is doctor or patient
    if (
      appointment.doctor.toString() !== userId &&
      appointment.patient.toString() !== userId
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized"
      });
    }

    // Generate link (in real implementation, integrate with Zoom/Google Meet API)
    let videoLink = "";
    switch (provider) {
      case "zoom":
        // TODO: Create Zoom meeting via API
        videoLink = `https://zoom.us/j/appointment-${appointmentId}`;
        break;
      case "google-meet":
        // TODO: Create Google Meet via API
        videoLink = `https://meet.google.com/appointment-${appointmentId}`;
        break;
      case "jitsi":
        videoLink = `https://meet.jit.si/medimind-${appointmentId}`;
        break;
      case "custom":
        videoLink = `${process.env.CUSTOM_VIDEO_URL}/room/${appointmentId}`;
        break;
    }

    appointment.videoConsultationLink = videoLink;
    appointment.videoConsultationProvider = provider;

    const updatedAppointment = await appointment.save();

    // Create notification for both patient and doctor
    [appointment.patient, appointment.doctor].forEach(async (userId) => {
      const notification = new Notification({
        recipient: userId,
        type: "video_consultation_link_generated",
        title: "Video Consultation Link Ready",
        message: `Video consultation link has been generated for your appointment`,
        relatedAppointment: appointmentId,
        isRead: false
      });
      await notification.save();
    });

    res.status(200).json({
      success: true,
      message: "Video consultation link generated",
      appointment: updatedAppointment,
      videoLink
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Record Video Consultation Session
export const recordVideoConsultationSession = async (req, res) => {
  try {
    const userId = req.user.id;
    const { appointmentId } = req.params;
    const { action, startedAt, endedAt, recordingUrl } = req.body;

    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    if (appointment.doctor.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: "Only the doctor can record session"
      });
    }

    if (action === "start") {
      appointment.videoConsultationStartedAt = new Date(startedAt);
    } else if (action === "end") {
      appointment.videoConsultationEndedAt = new Date(endedAt);
      if (startedAt && endedAt) {
        const duration = (new Date(endedAt) - new Date(startedAt)) / (1000 * 60);
        appointment.videoConsultationDuration = Math.round(duration);
      }
    }

    if (recordingUrl) {
      appointment.videoRecordingUrl = recordingUrl;
    }

    const updatedAppointment = await appointment.save();

    res.status(200).json({
      success: true,
      message: "Video consultation session recorded",
      appointment: updatedAppointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get Appointment Dashboard (Patient View)
export const getPatientAppointmentDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get all appointments with counts by status
    const appointments = await Appointment.find({ patient: userId })
      .populate("doctor", "name specialization profilePhoto")
      .sort({ appointmentDate: -1 });

    const stats = {
      total: appointments.length,
      pending: appointments.filter(a => a.status === "pending").length,
      confirmed: appointments.filter(a => a.status === "confirmed").length,
      completed: appointments.filter(a => a.status === "completed").length,
      cancelled: appointments.filter(a => a.status === "cancelled").length,
      rejected: appointments.filter(a => a.status === "rejected").length
    };

    // Get upcoming appointments
    const now = new Date();
    const upcoming = appointments.filter(a => new Date(a.appointmentDate) > now && a.status === "confirmed");

    // Get past appointments
    const past = appointments.filter(a => new Date(a.appointmentDate) <= now && ["completed", "cancelled"].includes(a.status));

    // Get follow-ups requiring action
    const followUps = appointments.filter(a => a.followUpRequired && a.followUpDate && new Date(a.followUpDate) > now);

    res.status(200).json({
      success: true,
      stats,
      upcomingAppointments: upcoming.slice(0, 5),
      pastAppointments: past.slice(0, 5),
      followUpAppointments: followUps.slice(0, 3),
      totalAppointments: appointments.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get Appointment Dashboard (Doctor View)
export const getDoctorAppointmentDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get all appointments with counts by status
    const appointments = await Appointment.find({ doctor: userId })
      .populate("patient", "name email phone")
      .sort({ appointmentDate: -1 });

    const stats = {
      total: appointments.length,
      pending: appointments.filter(a => a.status === "pending").length,
      confirmed: appointments.filter(a => a.status === "confirmed").length,
      completed: appointments.filter(a => a.status === "completed").length,
      cancelled: appointments.filter(a => a.status === "cancelled").length,
      rejected: appointments.filter(a => a.status === "rejected").length
    };

    // Get pending requests
    const pending = appointments.filter(a => a.status === "pending");

    // Get today's appointments
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayAppointments = appointments.filter(
      a => new Date(a.appointmentDate) >= today && new Date(a.appointmentDate) < tomorrow && a.status === "confirmed"
    );

    // Get follow-ups to schedule
    const followUpsNeeded = appointments.filter(a => a.followUpRequired);

    res.status(200).json({
      success: true,
      stats,
      pendingRequests: pending,
      todayAppointments,
      followUpsNeeded: followUpsNeeded.slice(0, 5),
      totalAppointments: appointments.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
