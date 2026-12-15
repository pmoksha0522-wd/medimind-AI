import React from "react";
import "./PatientQuestionnaireDetails.css";

const CONSULTATION_TYPE_LABELS = {
  video: "Video Call Consultation",
  "in-person": "In-Person Consultation",
  phone: "Phone Call Consultation",
  clinic: "Clinic Consultation",
  "home-visit": "Home Visit Consultation",
};

const getReasonList = (questionnaire, appointment) => {
  const basic = questionnaire?.basicInfo || {};
  const candidates =
    appointment?.reasons?.length
      ? appointment.reasons
      : questionnaire?.reasons?.length
        ? questionnaire.reasons
        : basic.appointmentReasons?.length
          ? basic.appointmentReasons
          : [basic.appointmentReason || appointment?.reason || ""];
  return candidates.filter(Boolean);
};

const formatConsultationType = (value) =>
  CONSULTATION_TYPE_LABELS[String(value || "").toLowerCase()] ||
  value ||
  "N/A";

const formatGender = (value) =>
  value
    ? String(value).charAt(0).toUpperCase() + String(value).slice(1).toLowerCase()
    : "N/A";

export default function PatientQuestionnaireDetails({
  questionnaire,
  appointment,
}) {
  if (!questionnaire?.isCompleted) {
    return (
      <p className="pqm-empty">
        Patient has not submitted the questionnaire for this appointment yet.
      </p>
    );
  }

  const basic = questionnaire.basicInfo || {};
  const recipient = questionnaire.recipientDetails || {};
  const bookingFor =
    questionnaire.bookingFor || appointment?.bookingFor || "myself";
  const isSomeoneElse = bookingFor === "someone-else";
  const reasonList = getReasonList(questionnaire, appointment);
  const reason = reasonList.length ? reasonList.join(", ") : "N/A";
  const hasOtherReason = reasonList.includes("Other");
  const symptoms =
    questionnaire.symptoms ||
    (hasOtherReason ? appointment?.symptoms : "") ||
    "";
  const consultationType =
    questionnaire.consultationType || appointment?.consultationType || "";
  const consultationLabel = formatConsultationType(consultationType);
  const isVideo = String(consultationType).toLowerCase() === "video";

  return (
    <div className="pqm-container">
      <div>
        <p className="pqm-section-title">Basic Information</p>
        <div className="pqm-basic-grid">
          <div>
            <span className="pqm-label">Full Name</span>
            <span className="pqm-value">{basic.fullName || "N/A"}</span>
          </div>
          <div>
            <span className="pqm-label">Age</span>
            <span className="pqm-value">{basic.age ?? "N/A"}</span>
          </div>
          <div>
            <span className="pqm-label">Gender</span>
            <span className="pqm-value">{formatGender(basic.gender)}</span>
          </div>
          <div>
            <span className="pqm-label">Mobile Number</span>
            <span className="pqm-value">{basic.mobileNumber || "N/A"}</span>
          </div>
          <div>
            <span className="pqm-label">Email Address</span>
            <span className="pqm-value">{basic.emailAddress || "N/A"}</span>
          </div>
          <div>
            <span className="pqm-label">Appointment Reason</span>
            <span className="pqm-value">{reason}</span>
          </div>
        </div>
      </div>

      <div>
        <p className="pqm-section-title">Who Is This Appointment For?</p>
        <div className="pqm-basic-grid">
          <div>
            <span className="pqm-label">Booking For</span>
            <span className="pqm-value">
              {isSomeoneElse ? "Someone Else" : "Myself"}
            </span>
          </div>
          {isSomeoneElse && (
            <>
              <div>
                <span className="pqm-label">Patient / Recipient Name</span>
                <span className="pqm-value">{recipient.name || "N/A"}</span>
              </div>
              <div>
                <span className="pqm-label">Recipient Age</span>
                <span className="pqm-value">{recipient.age ?? "N/A"}</span>
              </div>
              <div>
                <span className="pqm-label">Recipient Gender</span>
                <span className="pqm-value">
                  {formatGender(recipient.gender)}
                </span>
              </div>
              <div>
                <span className="pqm-label">Recipient Mobile Number</span>
                <span className="pqm-value">
                  {recipient.mobileNumber || "N/A"}
                </span>
              </div>
              <div>
                <span className="pqm-label">Recipient Email Address</span>
                <span className="pqm-value">
                  {recipient.emailAddress || "Not provided"}
                </span>
              </div>
              <div>
                <span className="pqm-label">Relationship</span>
                <span className="pqm-value">
                  {recipient.relationship || "N/A"}
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      <div>
        <p className="pqm-section-title">Health Concern</p>
        <div className="pqm-basic-grid">
          <div>
            <span className="pqm-label">Main Reason for Consultation</span>
            <span className="pqm-value">{reason}</span>
          </div>
          {symptoms && (
            <div>
              <span className="pqm-label">Additional Symptoms</span>
              <span className="pqm-value pqm-symptoms">{symptoms}</span>
            </div>
          )}
          <div>
            <span className="pqm-label">Consultation Type</span>
            <span className="pqm-value pqm-type">
              {consultationLabel}
              {isVideo && <span className="pqm-badge video">Video Call</span>}
            </span>
          </div>
        </div>
      </div>

      {questionnaire.completedAt && (
        <p className="pqm-submitted">
          Submitted on {new Date(questionnaire.completedAt).toLocaleString()}
        </p>
      )}
    </div>
  );
}
