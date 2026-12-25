import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Heart, Users, CheckCircle, Shield, Stethoscope, Loader, AlertCircle, ArrowRight } from "lucide-react";
import "../styles/ConsultationServices.css";

const iconMap = {
  stethoscope: <Stethoscope size={22} />,
  heart:        <Heart size={22} />,
  "check-circle": <CheckCircle size={22} />,
  users:        <Users size={22} />,
  shield:       <Shield size={22} />
};

// One unique, confirmed-live image per service name
const SERVICE_IMAGES = {
  "Standard Consultation": {
    src: "https://images.unsplash.com/photo-1666214280557-f1b5022eb634?auto=format&fit=crop&w=800&q=80",
    alt: "Doctor in white coat ready for a standard health consultation"
  },
  "Specialist Consultation": {
    src: "https://images.unsplash.com/photo-1504813184591-01572f98c85f?auto=format&fit=crop&w=800&q=80",
    alt: "Specialist doctor examining a patient in a clinical setting"
  },
  "Follow-up Consultation": {
    src: "https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?auto=format&fit=crop&w=800&q=80",
    alt: "Doctor discussing treatment progress during a follow-up visit"
  },
  "Second Opinion Consultation": {
    src: "https://images.unsplash.com/photo-1559757175-0eb30cd8c063?auto=format&fit=crop&w=800&q=80",
    alt: "Two doctors reviewing medical records for a second opinion"
  },
  "Preventive Health Consultation": {
    src: "https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=800&q=80",
    alt: "Healthy food and lifestyle choices for preventive healthcare"
  },
};

const getServiceImage = (name) =>
  SERVICE_IMAGES[name] || {
    src: "https://images.unsplash.com/photo-1530026186672-2cd00ffc50fe?auto=format&fit=crop&w=800&q=80",
    alt: "Healthcare consultation service"
  };

export default function ConsultationServices() {
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      setLoading(true);
      const response = await axios.get("http://localhost:5000/api/appointments/services");
      if (response.data.success) {
        setServices(response.data.services);
      }
    } catch (err) {
      setError("Failed to load consultation services");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleBookNow = (service) => {
    navigate("/book-appointment", { state: { selectedService: service } });
  };

  if (loading) {
    return (
      <div className="cs-container">
        <div className="cs-loading">
          <Loader size={40} className="spinner" />
          <p>Loading consultation services...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="cs-container">

      {/* ── Hero Banner ── */}
      <div className="cs-hero-banner">
        <img
          className="cs-hero-img"
          src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1400&q=80"
          alt="Modern hospital corridor representing professional healthcare services"
          loading="eager"
        />
        <div className="cs-hero-overlay" />
        <div className="cs-hero-content">
          <div className="cs-hero-icon"><Stethoscope size={26} /></div>
          <div>
            <p className="cs-hero-eyebrow">HEALTHCARE SERVICES</p>
            <h1 className="cs-hero-title">Consultation Services</h1>
            <p className="cs-hero-subtitle">
              Choose the consultation that best fits your healthcare needs and connect with a qualified doctor today.
            </p>
          </div>
        </div>
        <div className="cs-hero-strip">
          <div className="cs-hero-strip-item"><CheckCircle size={15} /><span>Qualified doctors</span></div>
          <div className="cs-hero-strip-divider" />
          <div className="cs-hero-strip-item"><CheckCircle size={15} /><span>Multiple consultation types</span></div>
          <div className="cs-hero-strip-divider" />
          <div className="cs-hero-strip-item"><CheckCircle size={15} /><span>Instant booking</span></div>
          <div className="cs-hero-strip-divider" />
          <div className="cs-hero-strip-item"><CheckCircle size={15} /><span>Secure & private</span></div>
        </div>
      </div>

      {error && (
        <div className="cs-error">
          <AlertCircle size={20} />
          <p>{error}</p>
        </div>
      )}

      {/* ── Services Grid ── */}
      <div className="cs-grid">
        {services.map((service) => {
          const img = getServiceImage(service.name);
          return (
            <div key={service.id} className="cs-service-card">

              {/* Card image */}
              <div className="cs-card-image">
                <img src={img.src} alt={img.alt} loading="lazy" />
                <div className="cs-card-image-icon">
                  {iconMap[service.icon] || <Stethoscope size={22} />}
                </div>
              </div>

              {/* Header */}
              <div className="cs-card-header">
                <h2>{service.name}</h2>
              </div>

              <p className="cs-description">{service.description}</p>

              <div className="cs-details">
                <h4>Included Benefits:</h4>
                <ul>
                  {service.details.map((detail, idx) => (
                    <li key={idx}>
                      <CheckCircle size={15} />
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                className="cs-book-btn"
                onClick={() => handleBookNow(service)}
              >
                Book Now <ArrowRight size={15} />
              </button>
            </div>
          );
        })}
      </div>

      {/* ── Info Banner ── */}
      <div className="cs-info-banner">
        <Heart size={24} />
        <div>
          <h3>About Our Services</h3>
          <p>
            All consultations are conducted by qualified healthcare professionals.
            Your health and privacy are our top priorities. Each consultation is
            designed to provide you with professional medical guidance and support.
          </p>
        </div>
      </div>

    </div>
  );
}
