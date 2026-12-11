import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Heart, Users, CheckCircle, Shield, Stethoscope, Loader, AlertCircle } from "lucide-react";
import "../styles/ConsultationServices.css";

const iconMap = {
  stethoscope: <Stethoscope size={40} />,
  heart: <Heart size={40} />,
  "check-circle": <CheckCircle size={40} />,
  users: <Users size={40} />,
  shield: <Shield size={40} />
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
    navigate("/book-appointment", { 
      state: { 
        selectedService: service 
      } 
    });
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
      {/* Page Header */}
      <div className="page-heading">
        <div>
          <p className="eyebrow">HEALTHCARE SERVICES</p>
          <h1>Consultation Services</h1>
          <p className="muted">Choose the consultation service that best fits your healthcare needs</p>
        </div>
      </div>

      {error && (
        <div className="cs-error">
          <AlertCircle size={20} />
          <p>{error}</p>
        </div>
      )}

      {/* Services Grid */}
      <div className="cs-grid">
        {services.map((service) => (
          <div key={service.id} className="cs-service-card">
            <div className="cs-card-header">
              <div className="cs-icon">
                {iconMap[service.icon] || <Stethoscope size={40} />}
              </div>
              <h2>{service.name}</h2>
            </div>

            <p className="cs-description">{service.description}</p>

            <div className="cs-details">
              <h4>Included Benefits:</h4>
              <ul>
                {service.details.map((detail, idx) => (
                  <li key={idx}>
                    <CheckCircle size={16} />
                    <span>{detail}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button 
              className="cs-book-btn"
              onClick={() => handleBookNow(service)}
            >
              Book Now
            </button>
          </div>
        ))}
      </div>

      {/* Information Banner */}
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
