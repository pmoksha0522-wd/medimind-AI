import Appointment from "../models/Appointment.js";
import { createRazorpayOrder, verifyRazorpaySignature } from "../services/razorpayService.js";

export const createAppointmentPaymentOrder = async (req, res) => {
  try {
    const appointment = await Appointment.findOne({
      _id: req.body.appointmentId,
      patient: req.user.id,
      status: "pending"
    });
    if (!appointment) {
      return res.status(404).json({ success: false, message: "Pending appointment not found" });
    }
    if (appointment.payment?.method !== "razorpay") {
      return res.status(400).json({ success: false, message: "This appointment uses pay at clinic." });
    }
    if (!Number.isFinite(appointment.totalAmount) || appointment.totalAmount <= 0) {
      return res.status(400).json({ success: false, message: "Appointment amount is invalid" });
    }

    const { order, keyId } = await createRazorpayOrder({
      amount: Math.round(appointment.totalAmount * 100),
      receipt: String(appointment.appointmentId || appointment._id).slice(0, 40)
    });
    appointment.payment = { ...appointment.payment?.toObject?.(), orderId: order.id, status: "created" };
    await appointment.save();
    return res.json({
      success: true,
      keyId,
      order: { id: order.id, amount: order.amount, currency: order.currency },
      appointment: { id: appointment._id, appointmentId: appointment.appointmentId }
    });
  } catch (error) {
    console.error("Razorpay order creation error:", error.message);
    return res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
};

export const selectPayAtClinic = async (req, res) => {
  try {
    const appointment = await Appointment.findOne({
      _id: req.body.appointmentId,
      patient: req.user.id,
      status: "pending"
    });
    if (!appointment) {
      return res.status(404).json({ success: false, message: "Pending appointment not found" });
    }
    if (appointment.payment?.status === "paid") {
      return res.status(409).json({ success: false, message: "This appointment has already been paid online." });
    }
    appointment.payment.method = "pay_at_clinic";
    appointment.payment.status = "pending";
    await appointment.save();
    return res.json({ success: true, appointment });
  } catch (error) {
    console.error("Pay-at-clinic selection error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to update payment method." });
  }
};

export const verifyAppointmentPayment = async (req, res) => {
  try {
    const { appointmentId, razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body;
    const appointment = await Appointment.findOne({ _id: appointmentId, patient: req.user.id, status: "pending" });
    if (!appointment || appointment.payment?.method !== "razorpay" || appointment.payment?.orderId !== orderId) {
      return res.status(400).json({ success: false, message: "Payment order does not match this appointment" });
    }
    if (!verifyRazorpaySignature({ orderId, paymentId, signature })) {
      return res.status(400).json({ success: false, message: "Payment signature verification failed" });
    }
    appointment.payment = { ...appointment.payment?.toObject?.(), orderId, paymentId, status: "paid", paidAt: new Date() };
    await appointment.save();
    return res.json({ success: true, message: "Payment verified", appointment });
  } catch (error) {
    console.error("Razorpay payment verification error:", error.message);
    return res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
};
