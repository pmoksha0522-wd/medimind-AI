import React, { useState, useEffect } from "react";
import axios from "axios";
import { Loader, AlertCircle, Heart } from "lucide-react";
import DatePicker, { getTodayString } from "./DatePicker";

// Phase 7-11 rendering component
export const BookingPhasesRenderer = {
  // Phase 7: Consultation Details
  renderPhase7: (formData, setFormData) => {
    const consultationType = formData.consultationType;

    if (consultationType === "phone") {
      return (
        <div className="ba-phase">
          <h2>Phone Consultation Details</h2>
          <div className="ba-info-box">
            <p><strong>Consultation Type:</strong> Phone Call</p>
            <p><strong>Duration:</strong> 30 minutes</p>
            <p><strong>Fee:</strong> ₹500 - ₹2000 (varies by doctor)</p>
          </div>
          <div className="ba-form-group">
            <label htmlFor="bp-appointment-date-p7">Preferred Date *</label>
            <DatePicker
              id="bp-appointment-date-p7"
              value={formData.appointmentDate}
              onChange={(value) => setFormData({ ...formData, appointmentDate: value })}
              min={getTodayString()}
              placeholder="Select appointment date"
              ariaLabel="Preferred appointment date"
            />
          </div>
        </div>
      );
    } else if (consultationType === "clinic") {
      return (
        <div className="ba-phase">
          <h2>Clinic Consultation Details</h2>
          <div className="ba-info-box">
            <p><strong>Consultation Type:</strong> In-Person at Clinic</p>
            <p><strong>Duration:</strong> 30-45 minutes</p>
            <p><strong>Fee:</strong> ₹800 - ₹3000 (varies by doctor)</p>
          </div>
          <div className="ba-form-group">
            <label htmlFor="bp-appointment-date-p7">Preferred Date *</label>
            <DatePicker
              id="bp-appointment-date-p7"
              value={formData.appointmentDate}
              onChange={(value) => setFormData({ ...formData, appointmentDate: value })}
              min={getTodayString()}
              placeholder="Select appointment date"
              ariaLabel="Preferred appointment date"
            />
          </div>
          <div className="ba-form-group">
            <label>Full Address for Clinic Visit</label>
            <textarea
              value={formData.location.fullAddress}
              onChange={(e) => setFormData({
                ...formData,
                location: { ...formData.location, fullAddress: e.target.value }
              })}
              placeholder="Your home or clinic address"
              rows="3"
            />
          </div>
        </div>
      );
    } else {
      return (
        <div className="ba-phase">
          <h2>Home Visit Consultation Details</h2>
          <div className="ba-info-box">
            <p><strong>Consultation Type:</strong> Doctor Home Visit</p>
            <p><strong>Duration:</strong> 45-60 minutes</p>
            <p><strong>Fee:</strong> ₹1500 - ₹5000 + Travel Charges</p>
          </div>
          <div className="ba-form-group">
            <label htmlFor="bp-appointment-date-p7">Preferred Date *</label>
            <DatePicker
              id="bp-appointment-date-p7"
              value={formData.appointmentDate}
              onChange={(value) => setFormData({ ...formData, appointmentDate: value })}
              min={getTodayString()}
              placeholder="Select appointment date"
              ariaLabel="Preferred appointment date"
            />
          </div>
          <div className="ba-form-group">
            <label>Complete Home Address *</label>
            <textarea
              value={formData.location.fullAddress}
              onChange={(e) => setFormData({
                ...formData,
                location: { ...formData.location, fullAddress: e.target.value }
              })}
              placeholder="Full address where the doctor should visit"
              rows="3"
              required
            />
          </div>
          <div className="ba-form-group">
            <label>Landmark (Optional)</label>
            <input
              type="text"
              value={formData.location.landmark}
              onChange={(e) => setFormData({
                ...formData,
                location: { ...formData.location, landmark: e.target.value }
              })}
              placeholder="Nearby landmark to help doctor find location"
            />
          </div>
        </div>
      );
    }
  },

  // Phase 8: Doctor Selection
  renderPhase8: (formData, setFormData, doctors, loading) => (
    <div className="ba-phase">
      <h2>Select Your Doctor</h2>
      {loading ? (
        <div className="ba-loading">
          <Loader size={40} className="spinner" />
          <p>Loading available doctors...</p>
        </div>
      ) : doctors && doctors.length > 0 ? (
        <div className="ba-doctors-grid">
          {doctors.map((doctor) => (
            <div
              key={doctor._id}
              className={`ba-doctor-card ${formData.doctorId === doctor._id ? "selected" : ""}`}
              onClick={() => setFormData({ ...formData, doctorId: doctor._id, doctor })}
            >
              <div className="ba-doctor-info">
                <h3>{doctor.name}</h3>
                <p className="ba-specialization">{doctor.specialization || "General Physician"}</p>
                {doctor.experience && (
                  <p className="ba-experience">{doctor.experience}+ years experience</p>
                )}
                <p className="ba-fee">₹{doctor.consultationFee || 500}/consultation</p>
                {doctor.rating > 0 && (
                  <p className="ba-rating">⭐ {doctor.rating}/5</p>
                )}
              </div>
              <div className="ba-doctor-select">
                <input
                  type="radio"
                  name="doctor"
                  checked={formData.doctorId === doctor._id}
                  onChange={() => setFormData({ ...formData, doctorId: doctor._id, doctor })}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="ba-empty">
          <AlertCircle size={40} />
          <p>No doctors available for this consultation type</p>
        </div>
      )}
    </div>
  ),

  // Phase 9: Time Slot Selection
  renderPhase9: (formData, setFormData, slots, loading) => (
    <div className="ba-phase">
      <h2>Select Appointment Date & Time</h2>
      <div className="ba-form-group">
        <label htmlFor="bp-appointment-date-p9">Preferred Date *</label>
        <DatePicker
          id="bp-appointment-date-p9"
          value={formData.appointmentDate}
          onChange={(value) => setFormData({ ...formData, appointmentDate: value })}
          min={getTodayString()}
          placeholder="Select appointment date"
          ariaLabel="Preferred appointment date"
        />
      </div>

      {loading ? (
        <div className="ba-loading">
          <Loader size={40} className="spinner" />
          <p>Loading available time slots...</p>
        </div>
      ) : (
        <div className="ba-form-group">
          <label>Select Time Slot *</label>
          <div className="ba-slots-grid">
            {slots && slots.length > 0 ? (
              slots.map((slot, idx) => (
                <button
                  key={idx}
                  className={`ba-slot-btn ${formData.appointmentTime === slot.startTime ? "selected" : ""}`}
                  onClick={() => setFormData({ ...formData, appointmentTime: slot.startTime })}
                  disabled={slot.isBooked}
                >
                  {slot.startTime} - {slot.endTime}
                </button>
              ))
            ) : (
              <p style={{ gridColumn: "1/-1", color: "var(--ba-muted)" }}>
                No available slots for this date
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  ),

  // Phase 10: Appointment Summary
  renderPhase10: (formData) => {
    const totalAmount = (formData.doctor?.consultationFee || 500) + (formData.consultationType === "home-visit" ? 500 : 0);

    return (
      <div className="ba-phase">
        <h2>Review Your Appointment</h2>
        
        <div className="ba-summary-section">
          <h4>Service Details</h4>
          <div className="ba-summary-item">
            <span>Service:</span>
            <strong>{formData.selectedService?.name}</strong>
          </div>
          <div className="ba-summary-item">
            <span>Consultation Type:</span>
            <strong>{formData.consultationType.toUpperCase()}</strong>
          </div>
        </div>

        <div className="ba-summary-section">
          <h4>Patient Information</h4>
          <div className="ba-summary-item">
            <span>Name:</span>
            <strong>{formData.patientDetails.name}</strong>
          </div>
          <div className="ba-summary-item">
            <span>Age:</span>
            <strong>{formData.patientDetails.age}</strong>
          </div>
          <div className="ba-summary-item">
            <span>Phone:</span>
            <strong>{formData.patientDetails.phone}</strong>
          </div>
        </div>

        <div className="ba-summary-section">
          <h4>Health Concern</h4>
          <div className="ba-summary-item">
            <span>Reason:</span>
            <strong>{formData.reason}</strong>
          </div>
          <div className="ba-summary-item">
            <span>Symptoms:</span>
            <strong>{formData.symptoms}</strong>
          </div>
        </div>

        <div className="ba-summary-section">
          <h4>Doctor & Appointment</h4>
          <div className="ba-summary-item">
            <span>Doctor:</span>
            <strong>{formData.doctor?.name}</strong>
          </div>
          <div className="ba-summary-item">
            <span>Date & Time:</span>
            <strong>{new Date(formData.appointmentDate).toLocaleDateString()} at {formData.appointmentTime}</strong>
          </div>
        </div>

        <div className="ba-summary-section">
          <h4>Location</h4>
          <div className="ba-summary-item">
            <span>City:</span>
            <strong>{formData.location.city}, {formData.location.state}</strong>
          </div>
        </div>

        {formData.uploadedDocuments.length > 0 && (
          <div className="ba-summary-section">
            <h4>Uploaded Documents</h4>
            <div className="ba-summary-item">
              <span>Files:</span>
              <strong>{formData.uploadedDocuments.length} file(s) attached</strong>
            </div>
          </div>
        )}

        <div className="ba-summary-section ba-pricing">
          <h4>Payment Summary</h4>
          <div className="ba-summary-item">
            <span>Consultation Fee:</span>
            <strong>₹{formData.doctor?.consultationFee || 500}</strong>
          </div>
          {formData.consultationType === "home-visit" && (
            <div className="ba-summary-item">
              <span>Travel Charges:</span>
              <strong>₹500</strong>
            </div>
          )}
          <div className="ba-summary-item ba-total">
            <span>Total Amount:</span>
            <strong>₹{totalAmount}</strong>
          </div>
        </div>

        <div className="ba-confirmation-box">
          <Heart size={20} />
          <p>
            By booking this appointment, you agree to the terms and conditions 
            and medical privacy policy.
          </p>
        </div>
      </div>
    );
  }
};

export default BookingPhasesRenderer;
