import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import axios from "axios";
import {
  Star,
  Loader,
  AlertCircle,
  CheckCircle,
  Clock,
  MapPin,
  Briefcase,
  Award,
  ArrowLeft,
  Heart,
  FileText,
  X
} from "lucide-react";
import "../styles/DoctorDetails.css";

export default function DoctorDetails() {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const availabilityRef = useRef(null);
  const shouldScrollToBooking = searchParams.get("book") === "true";

  const [doctor, setDoctor] = useState(null);
  const [availability, setAvailability] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [showBooking, setShowBooking] = useState(false);
  const [consultationType, setConsultationType] = useState("phone");
  const [bookingLoading, setBookingLoading] = useState(false);

  const [bookingData, setBookingData] = useState({
    name: user?.name || "",
    age: user?.age || "",
    gender: user?.gender || "",
    phone: user?.phone || "",
    email: user?.email || "",
    reason: "",
    symptoms: "",
    termsAccepted: false
  });

  useEffect(() => {
    fetchDoctorDetails();
  }, [doctorId]);

  useEffect(() => {
    if (selectedDate && doctorId) {
      fetchAvailability();
    }
  }, [selectedDate, consultationType, doctorId]);

  useEffect(() => {
    if (!loading && doctor && shouldScrollToBooking && availabilityRef.current) {
      availabilityRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }
  }, [loading, doctor, shouldScrollToBooking]);

  const fetchDoctorDetails = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `http://localhost:5000/api/appointments/doctors/${doctorId}`
      );
      if (response.data.success) {
        setDoctor(response.data.doctor);
        setError(null);
      }
    } catch (err) {
      setError("Failed to load doctor details");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailability = async () => {
    try {
      const dateStr = new Date(selectedDate).toISOString().split("T")[0];
      const response = await axios.get(
        `http://localhost:5000/api/appointments/slots?doctorId=${doctorId}&date=${dateStr}&consultationType=${consultationType}`
      );
      if (response.data.success) {
        setAvailability(response.data.slots || []);
      }
    } catch (err) {
      console.error("Failed to fetch availability:", err);
      setAvailability([]);
    }
  };

  const getNextSevenDays = () => {
    const dates = [];
<<<<<<< HEAD
    for (let i = 1; dates.length < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      if ([0, 6].includes(date.getDay())) continue;
=======
    for (let i = 1; i <= 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
      dates.push(date);
    }
    return dates;
  };

  const formatDate = (date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric"
    });
  };

  const handleBookAppointment = async () => {
<<<<<<< HEAD
    if (!selectedDate || [0, 6].includes(new Date(selectedDate).getDay())) {
      setError("Please select a weekday appointment date");
      return;
    }
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    if (!bookingData.name || !bookingData.reason || !bookingData.symptoms || !bookingData.phone) {
      setError("Please fill all required fields");
      return;
    }

    if (!bookingData.termsAccepted) {
      setError("Please accept terms and conditions");
      return;
    }

    setBookingLoading(true);
    setError(null);

    try {
      const dateStr = new Date(selectedDate).toISOString().split("T")[0];
      
      const payload = {
        consultationService: "Standard Consultation",
        consultationType,
        bookingFor: "myself",
        patientDetails: {
          name: bookingData.name,
          age: bookingData.age,
          gender: bookingData.gender,
          phone: bookingData.phone,
          email: bookingData.email,
          relationship: "self"
        },
        reason: bookingData.reason,
        symptoms: bookingData.symptoms,
        symptomStartDate: new Date().toISOString().split("T")[0],
        symptomDuration: "1 day",
        previousDoctorConsultation: false,
        previousCondition: "",
        location: {
          country: "India",
          state: "Maharashtra",
          city: "Mumbai",
          areaOrPincode: "400001"
        },
        appointmentDate: dateStr,
        appointmentTime: selectedSlot,
        doctorId,
        consultationFee: doctor?.consultationFee || 500,
        additionalCharges: consultationType === "home-visit" ? 500 : 0,
        termsAccepted: true
      };

      const response = await axios.post(
        "http://localhost:5000/api/appointments",
        payload,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        }
      );

      if (response.data.success) {
        const createdAppointment = response.data.appointment;
        setShowBooking(false);
        if (createdAppointment?._id) {
          navigate(`/questionnaire/${createdAppointment._id}`);
        } else {
          navigate("/appointments", {
            state: {
              message: `Appointment booked successfully! ID: ${response.data.appointmentId}`,
              appointmentId: response.data.appointmentId
            }
          });
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to book appointment");
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="dd-container">
        <div className="dd-loading">
          <Loader size={40} className="spinner" />
          <p>Loading doctor details...</p>
        </div>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="dd-container">
        <div className="dd-error">
          <AlertCircle size={40} />
          <p>Doctor not found</p>
          <button onClick={() => navigate(-1)}>Go Back</button>
        </div>
      </div>
    );
  }

  const consultationFee = doctor.consultationFee || 500;
  const totalFee = consultationType === "home-visit" ? consultationFee + 500 : consultationFee;

  return (
    <div className="dd-container">
      {/* Back Button */}
      <button className="dd-back-btn" onClick={() => navigate(-1)}>
        <ArrowLeft size={20} />
        Back
      </button>

      {error && (
        <div className="dd-error-banner">
          <AlertCircle size={20} />
          <p>{error}</p>
          <button onClick={() => setError(null)}>
            <X size={18} />
          </button>
        </div>
      )}

      <div className="dd-content">
        {/* Doctor Profile Section */}
        <div className="dd-profile-card">
          <div className="dd-profile-header">
            <div className="dd-doctor-info">
              <h1>{doctor.name}</h1>
              <p className="dd-specialization">{doctor.specialization || "General Physician"}</p>
              
              {doctor.rating && (
                <div className="dd-rating">
                  <Star size={20} fill="currentColor" />
                  <span>{doctor.rating}/5.0</span>
                </div>
              )}
            </div>

            {doctor.profilePhoto && (
              <div className="dd-photo">
                <img src={doctor.profilePhoto} alt={doctor.name} />
              </div>
            )}
          </div>

          {/* Quick Stats */}
          <div className="dd-stats">
            <div className="dd-stat">
              <Briefcase size={20} />
              <div>
                <small>Experience</small>
                <strong>{doctor.experience || 0}+ years</strong>
              </div>
            </div>

            <div className="dd-stat">
              <Award size={20} />
              <div>
                <small>Qualifications</small>
                <strong>{doctor.qualifications?.length || 0} degrees</strong>
              </div>
            </div>

            <div className="dd-stat">
              <Heart size={20} />
              <div>
                <small>Consultation Fee</small>
                <strong>₹{consultationFee}</strong>
              </div>
            </div>
          </div>

          {/* Bio */}
          {doctor.bio && (
            <div className="dd-bio">
              <h3>About</h3>
              <p>{doctor.bio}</p>
            </div>
          )}

          {/* Details */}
          <div className="dd-details-grid">
            {doctor.qualifications && doctor.qualifications.length > 0 && (
              <div className="dd-detail-box">
                <h4>Qualifications</h4>
                <ul>
                  {doctor.qualifications.map((qual, idx) => (
                    <li key={idx}>{qual}</li>
                  ))}
                </ul>
              </div>
            )}

            {doctor.clinicAddress && (
              <div className="dd-detail-box">
                <h4>
                  <MapPin size={18} />
                  Clinic Address
                </h4>
                <p>{doctor.clinicAddress}</p>
              </div>
            )}

            {doctor.availableServices && doctor.availableServices.length > 0 && (
              <div className="dd-detail-box">
                <h4>Available Services</h4>
                <div className="dd-services">
                  {doctor.availableServices.map((service) => (
                    <span key={service} className="dd-service-badge">
                      {service === "phone" && "📞 Phone"}
                      {service === "clinic" && "🏥 Clinic"}
                      {service === "home-visit" && "🏠 Home Visit"}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Availability Section */}
        <div className="dd-availability-card" ref={availabilityRef}>
          <h2>Book Appointment</h2>

          {/* Consultation Type Selection */}
          <div className="dd-consultation-type">
            <label>Consultation Type *</label>
            <div className="dd-type-options">
              {["phone", "clinic", "home-visit"].map((type) => (
                <button
                  key={type}
                  className={`dd-type-btn ${consultationType === type ? "active" : ""}`}
                  onClick={() => setConsultationType(type)}
                >
                  {type === "phone" && "📞 Phone"}
                  {type === "clinic" && "🏥 Clinic"}
                  {type === "home-visit" && "🏠 Home Visit"}
                </button>
              ))}
            </div>
            {consultationType === "home-visit" && (
              <small className="dd-extra-charge">+₹500 travel charge</small>
            )}
          </div>

          {/* Date Selection */}
          <div className="dd-date-selection">
            <label>Select Date *</label>
            <div className="dd-date-grid">
              {getNextSevenDays().map((date, idx) => (
                <button
                  key={idx}
                  className={`dd-date-btn ${
                    selectedDate && new Date(selectedDate).toDateString() === date.toDateString()
                      ? "active"
                      : ""
                  }`}
                  onClick={() => setSelectedDate(date)}
                >
                  <span className="dd-date-day">{date.getDate()}</span>
                  <span className="dd-date-name">{formatDate(date).split(" ")[0]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Time Slot Selection */}
          {selectedDate && (
            <div className="dd-time-selection">
              <label>Select Time Slot *</label>
              {availability && availability.length > 0 ? (
                <div className="dd-slots-grid">
                  {availability.map((slot, idx) => (
                    <button
                      key={idx}
                      className={`dd-slot-btn ${
                        selectedSlot === slot.startTime ? "active" : ""
                      } ${slot.isBooked ? "booked" : ""}`}
                      onClick={() => !slot.isBooked && setSelectedSlot(slot.startTime)}
                      disabled={slot.isBooked}
                      title={slot.isBooked ? "This slot is already booked" : ""}
                    >
                      <Clock size={16} />
                      {slot.startTime}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="dd-no-slots">
                  <AlertCircle size={20} />
                  <p>No available slots for selected date</p>
                </div>
              )}
            </div>
          )}

          {/* Price Summary */}
          {selectedDate && selectedSlot && (
            <div className="dd-price-summary">
              <div className="dd-price-item">
                <span>Consultation Fee</span>
                <strong>₹{consultationFee}</strong>
              </div>
              {consultationType === "home-visit" && (
                <div className="dd-price-item">
                  <span>Travel Charge</span>
                  <strong>₹500</strong>
                </div>
              )}
              <div className="dd-price-total">
                <span>Total Amount</span>
                <strong>₹{totalFee}</strong>
              </div>
            </div>
          )}

          {/* Book Button */}
          {selectedDate && selectedSlot && (
            <button
              className="dd-book-btn"
              onClick={() => setShowBooking(true)}
              disabled={!selectedDate || !selectedSlot}
            >
              <Heart size={20} />
              Proceed to Book
            </button>
          )}
        </div>
      </div>

      {/* Booking Modal */}
      {showBooking && (
        <div className="dd-modal-overlay">
          <div className="dd-modal">
            <div className="dd-modal-header">
              <h2>Confirm Your Details</h2>
              <button
                className="dd-modal-close"
                onClick={() => setShowBooking(false)}
              >
                <X size={24} />
              </button>
            </div>

            <div className="dd-modal-body">
              {/* Booking Summary */}
              <div className="dd-booking-summary">
                <h3>Appointment Details</h3>
                <div className="dd-summary-item">
                  <span>Doctor</span>
                  <strong>{doctor.name}</strong>
                </div>
                <div className="dd-summary-item">
                  <span>Specialization</span>
                  <strong>{doctor.specialization}</strong>
                </div>
                <div className="dd-summary-item">
                  <span>Date & Time</span>
                  <strong>
                    {new Date(selectedDate).toLocaleDateString()} at {selectedSlot}
                  </strong>
                </div>
                <div className="dd-summary-item">
                  <span>Consultation Type</span>
                  <strong>
                    {consultationType === "phone" && "Phone Call"}
                    {consultationType === "clinic" && "Clinic Visit"}
                    {consultationType === "home-visit" && "Home Visit"}
                  </strong>
                </div>
                <div className="dd-summary-item">
                  <span>Total Amount</span>
                  <strong style={{ color: "#10b981", fontSize: "1.1em" }}>
                    ₹{totalFee}
                  </strong>
                </div>
              </div>

              {/* Patient Details Form */}
              <div className="dd-patient-form">
                <h3>Your Details</h3>

                <div className="dd-form-group">
                  <label>Name *</label>
                  <input
                    type="text"
                    value={bookingData.name}
                    onChange={(e) =>
                      setBookingData({ ...bookingData, name: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="dd-form-row">
                  <div className="dd-form-group">
                    <label>Age</label>
                    <input
                      type="number"
                      value={bookingData.age}
                      onChange={(e) =>
                        setBookingData({ ...bookingData, age: e.target.value })
                      }
                    />
                  </div>
                  <div className="dd-form-group">
                    <label>Gender</label>
                    <select
                      value={bookingData.gender}
                      onChange={(e) =>
                        setBookingData({ ...bookingData, gender: e.target.value })
                      }
                    >
                      <option value="">Select</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="dd-form-group">
                  <label>Phone *</label>
                  <input
                    type="tel"
                    value={bookingData.phone}
                    onChange={(e) =>
                      setBookingData({ ...bookingData, phone: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="dd-form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    value={bookingData.email}
                    onChange={(e) =>
                      setBookingData({ ...bookingData, email: e.target.value })
                    }
                  />
                </div>

                <div className="dd-form-group">
                  <label>Reason for Consultation *</label>
                  <select
                    value={bookingData.reason}
                    onChange={(e) =>
                      setBookingData({ ...bookingData, reason: e.target.value })
                    }
                    required
                  >
                    <option value="">Select reason</option>
                    <option value="Fever or infection">Fever or infection</option>
                    <option value="Pain or discomfort">Pain or discomfort</option>
                    <option value="Respiratory problems">Respiratory problems</option>
                    <option value="Skin problems">Skin problems</option>
                    <option value="Heart-related concerns">Heart-related concerns</option>
                    <option value="Digestive problems">Digestive problems</option>
                    <option value="General health concerns">General health concerns</option>
                    <option value="Mental wellness">Mental wellness</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="dd-form-group">
                  <label>Describe Your Symptoms *</label>
                  <textarea
                    value={bookingData.symptoms}
                    onChange={(e) =>
                      setBookingData({ ...bookingData, symptoms: e.target.value })
                    }
                    placeholder="Please describe your symptoms in detail..."
                    rows="4"
                    required
                  />
                </div>

                <label className="dd-checkbox">
                  <input
                    type="checkbox"
                    checked={bookingData.termsAccepted}
                    onChange={(e) =>
                      setBookingData({ ...bookingData, termsAccepted: e.target.checked })
                    }
                  />
                  <span>
                    I agree to the terms and conditions and medical privacy policy
                  </span>
                </label>
              </div>
            </div>

            <div className="dd-modal-footer">
              <button
                className="dd-btn-cancel"
                onClick={() => setShowBooking(false)}
              >
                Cancel
              </button>
              <button
                className="dd-btn-book"
                onClick={handleBookAppointment}
                disabled={bookingLoading}
              >
                {bookingLoading ? (
                  <>
                    <Loader size={18} className="spinner" />
                    Booking...
                  </>
                ) : (
                  <>
                    <CheckCircle size={18} />
                    Confirm Booking
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
