import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';
import { Link } from 'react-router-dom';

const Doctors = () => {
  const { t } = useTranslation();
  const [doctors, setDoctors] = useState([]);
  const [filteredDoctors, setFilteredDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const doctorPlaceholders = [
    'https://img.freepik.com/free-photo/portrait-hansome-young-male-doctor-man_171337-5068.jpg',
    'https://img.freepik.com/free-photo/smiling-female-doctor-with-medical-records-hospital-corridor_107420-63506.jpg',
    'https://img.freepik.com/free-photo/doctor-offering-medical-prescription_23-2148168514.jpg',
    'https://img.freepik.com/free-photo/smiling-asian-doctor-showing-thumbs-up-isolated-white_231208-11135.jpg'
  ];

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const response = await axios.get('/api/doctors', { withCredentials: true });
        setDoctors(response.data);
        setFilteredDoctors(response.data);
      } catch (error) {
        console.error('Error fetching doctors:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchDoctors();
  }, []);

  useEffect(() => {
    const filtered = doctors.filter(doc => 
      doc.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      doc.specialization.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredDoctors(filtered);
  }, [searchQuery, doctors]);

  return (
    <div className="container py-5">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4">
        <div>
          <h2 className="fw-bold mb-1 text-white">{t.doctors?.title || 'Our Doctors'}</h2>
          <p className="text-muted mb-0">{t.doctors?.subtitle || 'Experienced specialists dedicated to your care.'}</p>
        </div>
        <div className="d-flex gap-2 mt-3 mt-md-0">
          <div className="input-group">
            <span className="input-group-text bg-transparent border-secondary text-muted">
              <i className="bi bi-search"></i>
            </span>
            <input 
              type="text" 
              className="form-control bg-dark text-light border-secondary" 
              placeholder={t.doctors?.search_placeholder || 'Search by name or specialty...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Link to="/book" className="btn btn-primary text-nowrap">
            <i className="bi bi-calendar-check me-1"></i> {t.nav?.book_now || 'Book Now'}
          </Link>
        </div>
      </div>

      <div className="row g-4">
        {loading ? (
          <div className="col-12 text-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        ) : filteredDoctors.length > 0 ? (
          filteredDoctors.map((doctor, index) => (
            <div key={doctor.id} className="col-md-6">
              <Link to={`/doctor/${doctor.id}`} className="doctor-card-v2-horizontal shadow-sm h-100 d-block text-decoration-none">
                <div className="doc-card-header-v2-horizontal p-3">
                  <div className="d-flex gap-3">
                    <div className="doc-img-circle-container flex-shrink-0">
                      <img 
                        src={doctor.image_filename ? `/static/image/${doctor.image_filename}` : doctorPlaceholders[index % 4]} 
                        className="doc-img-circle-v2" 
                        alt={doctor.name} 
                      />
                    </div>
                    
                    <div className="doc-info-main-v2 flex-grow-1">
                      <div className="doc-name-row-v2 d-flex justify-content-between align-items-center">
                        <h5 className="doc-name-v2-new text-white mb-1">{doctor.name}</h5>
                        <i className="bi bi-chevron-right doc-card-arrow-v2 text-muted"></i>
                      </div>
                      <div className="doc-meta-row-v2 mb-2">
                        <span className="doc-meta-item small text-muted me-3">
                          <i className="bi bi-person-badge text-primary me-1"></i> {doctor.specialization}
                        </span>
                        <span className="doc-meta-item small text-muted">
                          <i className="bi bi-geo-alt text-primary me-1"></i> {Math.floor(Math.random() * 9) + 1}km
                        </span>
                      </div>
                      <div className="doc-rating-row-v2 d-flex align-items-center gap-2 mb-2">
                        <div className="stars-v2 text-warning small">
                          <i className="bi bi-star-fill"></i>
                          <i className="bi bi-star-fill"></i>
                          <i className="bi bi-star-fill"></i>
                          <i className="bi bi-star-fill"></i>
                          <i className="bi bi-star-half"></i>
                        </div>
                        <span className="rating-val-v2 text-white small">4.5</span>
                        <span className="rating-count-v2 text-muted x-small">({Math.floor(Math.random() * 400) + 100})</span>
                      </div>
                    </div>
                  </div>

                  <div className="doc-status-v2-new mt-2 small">
                    <i className="bi bi-check-circle-fill text-success me-1"></i> 
                    {doctor.available ? (
                      <span className="text-muted">{t.doctors?.available_remotely || 'Available Remotely'}</span>
                    ) : (
                      <span className="text-danger">{t.doctors?.currently_unavailable || 'Currently Unavailable'}</span>
                    )}
                  </div>

                  <div className="doc-slots-row-v2 d-flex gap-2 mt-3 overflow-auto pb-2">
                    {[11, 12, 13, 14, 15].map(day => (
                      <div key={day} className={`slot-item-v2 ${day === 13 ? 'unavailable' : 'available'} p-2 rounded text-center border`} style={{ minWidth: '70px' }}>
                        <span className="slot-date-v2 d-block small text-muted">{t.common?.mar || 'Mar'} {day}</span>
                        <span className="slot-status-v2 d-block x-small fw-bold">{day === 13 ? (t.common?.unavailable || 'Unavailable') : (t.common?.available || 'Available')}</span>
                      </div>
                    ))}
                  </div>
                  
                  <div className="doc-footer-v2 mt-3 pt-2 border-top border-secondary">
                    <div className="d-flex justify-content-between align-items-center">
                      <span className="text-muted small">
                        <i className="bi bi-building me-1"></i> {doctor.hospital_name || (t.common?.general_hospital || 'General Hospital')}
                      </span>
                      <span className="text-white fw-bold">₹{doctor.fees}</span>
                    </div>
                  </div>
                </div>
              </Link>
            </div>
          ))
        ) : (
          <div className="col-12 text-center py-5">
            <p className="text-muted">{t.doctors?.no_doctors_found || 'No doctors found matching your search.'}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Doctors;
