import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Star,
  Loader,
  AlertCircle,
  Search,
  Stethoscope,
  MapPin,
  Briefcase,
  Award,
  Heart
} from "lucide-react";
import "../styles/BrowseDoctors.css";

export default function BrowseDoctors() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [filteredDoctors, setFilteredDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [specialtyFilter, setSpecialtyFilter] = useState("all");
  const [specialties, setSpecialties] = useState([]);

  useEffect(() => {
    fetchDoctors();
  }, []);

  useEffect(() => {
    filterDoctors();
  }, [searchTerm, specialtyFilter, doctors]);

  const fetchDoctors = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(
        `http://localhost:5000/api/appointments/doctors`
      );
      if (response.data.success) {
        const doctorsList = response.data.doctors || [];
        setDoctors(doctorsList);
        
        // Extract unique specialties
        const unique = [...new Set(doctorsList.map(d => d.specialization).filter(Boolean))];
        setSpecialties(unique);
      }
    } catch (err) {
      console.error("Error fetching doctors:", err);
      setError("Failed to load doctors. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const filterDoctors = () => {
    let filtered = doctors;

    if (specialtyFilter !== "all") {
      filtered = filtered.filter(d => d.specialization === specialtyFilter);
    }

    if (searchTerm) {
      filtered = filtered.filter(d =>
        d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.specialization.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredDoctors(filtered);
  };

  const handleViewDoctor = (doctorId) => {
    navigate(`/doctor/${doctorId}`);
  };

  if (loading) {
    return (
      <div className="bd-container">
        <div className="bd-loading">
          <Loader size={40} className="spinner" />
          <p>Loading doctors...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bd-container">
      {/* Page Header */}
      <div className="page-heading">
        <div>
          <p className="eyebrow">FIND YOUR DOCTOR</p>
          <h1>Browse Doctors</h1>
          <p className="muted">Find and book appointments with qualified healthcare professionals</p>
        </div>
      </div>

      {error && (
        <div className="bd-error">
          <AlertCircle size={20} />
          <p>{error}</p>
        </div>
      )}

      {/* Filters Section */}
      <div className="bd-filters">
        {/* Search */}
        <div className="bd-search">
          <Search size={20} />
          <input
            type="text"
            placeholder="Search by name or specialty..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Specialty Filter */}
        <div className="bd-filter-select">
          <label>Specialty:</label>
          <select value={specialtyFilter} onChange={(e) => setSpecialtyFilter(e.target.value)}>
            <option value="all">All Specialties</option>
            {specialties.map((specialty) => (
              <option key={specialty} value={specialty}>
                {specialty}
              </option>
            ))}
          </select>
        </div>

        {/* Results Count */}
        <div className="bd-results-count">
          Showing {filteredDoctors.length} doctor{filteredDoctors.length !== 1 ? "s" : ""}
        </div>
      </div>

      {/* Doctors Grid */}
      {filteredDoctors.length > 0 ? (
        <div className="bd-doctors-grid">
          {filteredDoctors.map((doctor) => (
            <div key={doctor._id} className="bd-doctor-card">
              <div className="bd-card-top">
                {doctor.profilePhoto && (
                  <div className="bd-doctor-photo">
                    <img src={doctor.profilePhoto} alt={doctor.name} />
                  </div>
                )}
                <div className="bd-doctor-header">
                  <h3>{doctor.name}</h3>
                  <p className="bd-specialty">{doctor.specialization}</p>
                  
                  {doctor.rating && (
                    <div className="bd-rating">
                      <Star size={16} fill="currentColor" />
                      <span>{doctor.rating}/5.0</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Doctor Stats */}
              <div className="bd-stats">
                {doctor.experience && (
                  <div className="bd-stat-item">
                    <Briefcase size={16} />
                    <span>{doctor.experience}+ years</span>
                  </div>
                )}
                
                {doctor.consultationFee && (
                  <div className="bd-stat-item">
                    <Heart size={16} />
                    <span>₹{doctor.consultationFee}</span>
                  </div>
                )}
              </div>

              {/* Bio Preview */}
              {doctor.bio && (
                <p className="bd-bio-preview">
                  {doctor.bio.length > 80 ? `${doctor.bio.substring(0, 80)}...` : doctor.bio}
                </p>
              )}

              {/* Quick Services */}
              {doctor.availableServices && (
                <div className="bd-quick-services">
                  {doctor.availableServices.map((service) => (
                    <span key={service} className="bd-service-tag">
                      {service === "phone" && "📞"}
                      {service === "clinic" && "🏥"}
                      {service === "home-visit" && "🏠"}
                    </span>
                  ))}
                </div>
              )}

              {/* View Profile Button */}
              <button
                className="bd-view-btn"
                onClick={() => handleViewDoctor(doctor._id)}
              >
                View Profile & Book
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="bd-empty">
          <Stethoscope size={40} />
          <p>No doctors found matching your criteria</p>
          <button onClick={() => { setSearchTerm(""); setSpecialtyFilter("all"); }}>
            Clear Filters
          </button>
        </div>
      )}
    </div>
  );
}
