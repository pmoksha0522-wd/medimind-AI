
// import mongoose from "mongoose";

// const appointmentSchema = new mongoose.Schema(
//   {
//     appointmentId: {
//       type: String,
//       unique: true,
//       sparse: true
//     },
//     patient: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true
//     },
//     doctor: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true
//     },
//     consultationService: {
//       type: String,
//       enum: [
//         "Standard Consultation",
//         "Specialist Consultation",
//         "Follow-up Consultation",
//         "Second Opinion Consultation",
//         "Preventive Health Consultation"
//       ],
//       required: true
//     },
//     consultationType: {
//       type: String,
//       enum: ["phone", "clinic", "home-visit"],
//       required: true,
//       default: "phone"
//     },
//     bookingFor: {
//       type: String,
//       enum: ["myself", "someone-else"],
//       default: "myself"
//     },
//     patientDetails: {
//       name: {
//         type: String,
//         required: true
//       },
//       age: {
//         type: Number,
//         required: true
//       },
//       gender: {
//         type: String,
//         enum: ["male", "female", "other"],
//         required: true
//       },
//       phone: {
//         type: String,
//         required: true
//       },
//       email: {
//         type: String,
//         default: ""
//       },
//       relationship: String, // If booking for someone else
//       existingMedicalConditions: String,
//       medicalHistory: String
//     },
//     reason: {
//       type: String,
//       enum: [
//         "Fever or infection",
//         "Pain or discomfort",
//         "Respiratory problems",
//         "Skin problems",
//         "Heart-related concerns",
//         "Digestive problems",
//         "General health concerns",
//         "Mental wellness",
//         "Other"
//       ],
//       required: true
//     },
//     symptoms: {
//       type: String,
//       required: true
//     },
//     symptomStartDate: {
//       type: Date,
//       required: true
//     },
//     symptomDuration: {
//       type: String,
//       required: true
//     },
//     previousDoctorConsultation: {
//       type: Boolean,
//       default: false
//     },
//     previousCondition: {
//       type: String,
//       default: ""
//     },
//     uploadedDocuments: [
//       {
//         fileName: String,
//         fileUrl: String,
//         fileType: String, // pdf, image, etc.
//         uploadedAt: {
//           type: Date,
//           default: Date.now
//         }
//       }
//     ],
//     location: {
//       country: {
//         type: String,
//         default: "India"
//       },
//       state: {
//         type: String,
//         required: true
//       },
//       city: {
//         type: String,
//         required: true
//       },
//       areaOrPincode: {
//         type: String,
//         required: true
//       },
//       fullAddress: {
//         type: String,
//         default: ""
//       },
//       landmark: {
//         type: String,
//         default: ""
//       }
//     },
//     appointmentDate: {
//       type: Date,
//       required: true
//     },
//     appointmentTime: {
//       type: String,
//       required: true
//     },
//     consultationFee: {
//       type: Number,
//       required: true,
//       default: 0
//     },
//     additionalCharges: {
//       type: Number,
//       default: 0
//     },
//     totalAmount: {
//       type: Number,
//       required: true,
//       default: 0
//     },
//     status: {
//       type: String,
//       enum: [
//         "pending",
//         "confirmed",
//         "rejected",
//         "completed",
//         "cancelled"
//       ],
//       default: "pending"
//     },
//     rejectionReason: {
//       type: String,
//       default: null
//     },
//     clinicAddress: {
//       type: String,
//       default: null
//     },
//     doctorNotes: {
//       type: String,
//       default: ""
//     },
//     // Doctor Notes & Follow-ups
//     followUpNotes: [
//       {
//         doctorId: {
//           type: mongoose.Schema.Types.ObjectId,
//           ref: "User"
//         },
//         note: String,
//         createdAt: {
//           type: Date,
//           default: Date.now
//         },
//         isPrivate: {
//           type: Boolean,
//           default: false
//         }
//       }
//     ],
//     followUpRequired: {
//       type: Boolean,
//       default: false
//     },
//     followUpDate: Date,
//     followUpReason: String,
//     // Appointment Reminders
//     reminderSent: {
//       type: Boolean,
//       default: false
//     },
//     reminderSentAt: Date,
//     reminderType: {
//       type: String,
//       enum: ["email", "sms", "both"],
//       default: "both"
//     },
//     // Video Consultation
//     videoConsultationLink: String,
//     videoConsultationProvider: {
//       type: String,
//       enum: ["zoom", "google-meet", "jitsi", "custom"],
//       default: null
//     },
//     videoConsultationStartedAt: Date,
//     videoConsultationEndedAt: Date,
//     videoConsultationDuration: Number, // in minutes
//     videoRecordingUrl: String,
//     termsAccepted: {
//       type: Boolean,
//       default: false
//     }
//   },
//   { timestamps: true }
// );

// appointmentSchema.index({ patient: 1, appointmentDate: 1 });
// appointmentSchema.index({ doctor: 1, appointmentDate: 1 });
// appointmentSchema.index({ appointmentId: 1 });

// const Appointment =
//   mongoose.models.Appointment ||
//   mongoose.model("Appointment", appointmentSchema);

// export default Appointment;

import mongoose from "mongoose";

const APPOINTMENT_REASON_VALUES = [
  "Fever",
  "Infection",
  "Headache",
  "Body Pain",
  "Cough and Cold",
  "Stomach Problems",
  "Skin Problems",
  "General Health Checkup",
  "Follow-up Consultation",
  "Other",
  "Fever or infection",
  "Pain or discomfort",
  "Respiratory problems",
  "Heart-related concerns",
  "Digestive problems",
  "General health concerns",
  "Mental wellness"
];

const appointmentSchema = new mongoose.Schema(
  {
    appointmentId: {
      type: String,
      unique: true,
      sparse: true
    },

    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    consultationService: {
      type: String,
      enum: [
        "Standard Consultation",
        "Specialist Consultation",
        "Follow-up Consultation",
        "Second Opinion Consultation",
        "Preventive Health Consultation"
      ],
      required: true
    },

    consultationType: {
      type: String,
      enum: ["phone", "clinic", "home-visit", "video", "in-person"],
      required: true,
      default: "phone"
    },

    bookingFor: {
      type: String,
      enum: ["myself", "someone-else"],
      default: "myself"
    },

    patientDetails: {
      name: {
        type: String,
        required: true
      },
      age: {
        type: Number,
        required: true
      },
      gender: {
        type: String,
        enum: ["male", "female", "other"],
        required: true
      },
      phone: {
        type: String,
        required: true
      },
      email: {
        type: String,
        default: ""
      },
      relationship: String,
      existingMedicalConditions: String,
      medicalHistory: String
    },

    reason: {
      type: String,
      enum: APPOINTMENT_REASON_VALUES,
      required: true
    },

    reasons: {
      type: [{ type: String, enum: APPOINTMENT_REASON_VALUES }],
      default: undefined
    },

    symptoms: {
      type: String,
      default: ""
    },

    symptomStartDate: {
      type: Date
    },

    symptomDuration: {
      type: String,
      default: ""
    },

    previousDoctorConsultation: {
      type: Boolean,
      default: false
    },

    previousCondition: {
      type: String,
      default: ""
    },

    uploadedDocuments: [
      {
        fileName: String,
        fileUrl: String,
        fileType: String,
        uploadedAt: {
          type: Date,
          default: Date.now
        }
      }
    ],

    location: {
      country: {
        type: String,
        default: "India"
      },
      state: {
        type: String,
        default: ""
      },
      city: {
        type: String,
        default: ""
      },
      areaOrPincode: {
        type: String,
        default: ""
      },
      fullAddress: {
        type: String,
        default: ""
      },
      landmark: {
        type: String,
        default: ""
      }
    },

    appointmentDate: {
      type: Date,
      required: true
    },

    appointmentTime: {
      type: String,
      required: true
    },

    consultationFee: {
      type: Number,
      required: true,
      default: 0
    },

    additionalCharges: {
      type: Number,
      default: 0
    },

    totalAmount: {
      type: Number,
      required: true,
      default: 0
    },

    payment: {
      method: { type: String, enum: ["razorpay", "pay_at_clinic"], default: "razorpay" },
      orderId: { type: String, default: "" },
      paymentId: { type: String, default: "" },
      status: { type: String, enum: ["pending", "created", "paid", "failed"], default: "pending" },
      paidAt: { type: Date, default: null }
    },

    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "rejected",
        "completed",
        "cancelled"
      ],
      default: "pending"
    },

    rejectionReason: {
      type: String,
      default: null
    },

    clinicAddress: {
      type: String,
      default: null
    },

    doctorNotes: {
      type: String,
      default: ""
    },

    followUpNotes: [
      {
        doctorId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User"
        },
        note: String,
        createdAt: {
          type: Date,
          default: Date.now
        },
        isPrivate: {
          type: Boolean,
          default: false
        }
      }
    ],

    followUpRequired: {
      type: Boolean,
      default: false
    },

    followUpDate: Date,
    followUpReason: String,

    reminderSent: {
      type: Boolean,
      default: false
    },

    reminderSentAt: Date,

    reminderType: {
      type: String,
      enum: ["email", "sms", "both"],
      default: "both"
    },

    videoConsultationLink: String,

    videoConsultationProvider: {
      type: String,
      enum: ["zoom", "google-meet", "jitsi", "custom"],
      default: null
    },

    videoConsultationStartedAt: Date,
    videoConsultationEndedAt: Date,
    videoConsultationDuration: Number,
    videoRecordingUrl: String,

    termsAccepted: {
      type: Boolean,
      default: false
    },

    // Medical Questionnaire
    patientQuestionnaire: {
      patient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
      },
      doctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
      },
      basicInfo: {
        fullName: String,
        age: Number,
        gender: String,
        mobileNumber: String,
        emailAddress: String,
        appointmentReason: String,
        appointmentReasons: {
          type: [{ type: String, enum: APPOINTMENT_REASON_VALUES }],
          default: undefined
        }
      },
      bookingFor: {
        type: String,
        enum: ["myself", "someone-else", "patient"],
        default: "myself"
      },
      recipientDetails: {
        name: String,
        age: Number,
        gender: String,
        mobileNumber: String,
        emailAddress: String,
        relationship: String
      },
      reasons: {
        type: [{ type: String, enum: APPOINTMENT_REASON_VALUES }],
        default: undefined
      },
      symptoms: {
        type: String,
        default: ""
      },
      consultationType: {
        type: String,
        default: ""
      },
      medicalQuestions: [
        {
          questionNumber: {
            type: Number,
            required: true
          },
          question: {
            type: String,
            required: true
          },
          answer: {
            type: String,
            enum: ["yes", "no"],
            required: true
          }
        }
      ],
      completedAt: Date,
      isCompleted: {
        type: Boolean,
        default: false
      }
    }
  },
  { timestamps: true }
);

// Appointment indexes
appointmentSchema.index({ patient: 1, appointmentDate: 1 });
appointmentSchema.index({ doctor: 1, appointmentDate: 1 });
// The database enforces one active appointment per doctor, day, and time,
// including concurrent booking requests. Cancelled/rejected records release it.
appointmentSchema.index(
  { doctor: 1, appointmentDate: 1, appointmentTime: 1 },
  {
    name: "unique_active_doctor_appointment_slot",
    unique: true,
    partialFilterExpression: { status: { $in: ["pending", "confirmed"] } }
  }
);

const Appointment =
  mongoose.models.Appointment ||
  mongoose.model("Appointment", appointmentSchema);

export default Appointment;
