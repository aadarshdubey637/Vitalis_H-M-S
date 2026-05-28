import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';
import { Link, useSearchParams } from 'react-router-dom';

const Hospitals = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');

  const hospitalExteriors = [
    'https://images.pexels.com/photos/4386467/pexels-photo-4386467.jpeg?auto=compress&cs=tinysrgb&w=500',
    'https://images.pexels.com/photos/668298/pexels-photo-668298.jpeg?auto=compress&cs=tinysrgb&w=500',
    'https://images.pexels.com/photos/263402/pexels-photo-263402.jpeg?auto=compress&cs=tinysrgb&w=500',
    'https://images.pexels.com/photos/3279197/pexels-photo-3279197.jpeg?auto=compress&cs=tinysrgb&w=500',
    'https://images.pexels.com/photos/236380/pexels-photo-236380.jpeg?auto=compress&cs=tinysrgb&w=500',
    'https://images.pexels.com/photos/40568/medical-appointment-doctor-healthcare-40568.jpeg?auto=compress&cs=tinysrgb&w=500',
    'https://images.pexels.com/photos/247786/pexels-photo-247786.jpeg?auto=compress&cs=tinysrgb&w=500',
    'https://images.pexels.com/photos/127873/pexels-photo-127873.jpeg?auto=compress&cs=tinysrgb&w=500'
  ];

  const fetchHospitals = async (query = '') => {
    setLoading(true);
    try {
      const response = await axios.get(`/api/hospitals?q=${query}`);
      setHospitals(response.data);
    } catch (error) {
      console.error('Error fetching hospitals:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHospitals(searchParams.get('q') || '');
  }, [searchParams]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchHospitals(searchQuery);
  };

  return (
    <section className="py-5 min-vh-100" style={{ backgroundColor: '#020617' }}>
      <div className="container">
        <div className="text-center mb-5">
          <span className="badge bg-primary-soft-v2 mb-2 fw-semibold px-3 py-2 rounded-pill">
            {t.hospitals?.explore_badge || 'Explore Facilities'}
          </span>
          <h2 className="fw-bold mb-2 text-white display-6">
            {t.hospitals?.title || 'Find a Hospital Near You'}
          </h2>
          <p className="text-muted mb-4 lead">
            {t.hospitals?.subtitle || 'Discover top-rated hospitals and book appointments instantly.'}
          </p>
          
          {/* Search Bar */}
          <div className="row justify-content-center">
            <div className="col-md-8 col-lg-6">
              <form onSubmit={handleSearch} className="position-relative">
                <div className="input-group input-group-lg shadow-lg rounded-pill overflow-hidden border border-secondary">
                  <span className="input-group-text bg-dark border-0 text-muted ps-4">
                    <i className="bi bi-search"></i>
                  </span>
                  <input 
                    type="text" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="form-control bg-dark border-0 text-white py-3" 
                    placeholder={t.hospitals?.search_placeholder || 'Search by name or location (e.g. Bansal)...'}
                  />
                  <button type="submit" className="btn btn-primary px-5 fw-bold">
                    {t.common?.searching || 'Search'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <div className="row g-4">
          {loading ? (
            <div className="col-12 text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
          ) : hospitals.length > 0 ? (
            hospitals.map((hospital, index) => (
              <div key={hospital.id || index} className="col-md-6 col-lg-4">
                {hospital.id ? (
                  <Link to={`/hospital/${hospital.id}`} className="doctor-card-v2 h-100 d-block text-decoration-none">
                    <HospitalCardContent hospital={hospital} index={index} exterior={hospitalExteriors[index % 8]} t={t} />
                  </Link>
                ) : (
                  <a href={`https://www.openstreetmap.org/?mlat=${hospital.lat}&mlon=${hospital.lon}#map=16/${hospital.lat}/${hospital.lon}`} target="_blank" rel="noopener noreferrer" className="doctor-card-v2 h-100 d-block text-decoration-none">
                    <HospitalCardContent hospital={hospital} index={index} exterior={hospitalExteriors[index % 8]} t={t} />
                  </a>
                )}
              </div>
            ))
          ) : (
            <div className="col-12 text-center py-5">
              <div className="mb-3"><i className="bi bi-building-exclamation fs-1 text-muted"></i></div>
              <h4 className="text-white">{t.hospitals?.no_hospitals_found || 'No hospitals found'}</h4>
              <p className="text-muted">{t.hospitals?.search_try_again || 'Try searching for a different name or location.'}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

const HospitalCardContent = ({ hospital, index, exterior, t }) => {
  return (
    <div className="doc-card-header align-items-start h-100 p-3">
      <div className="d-flex gap-3 h-100">
        <div className="ratio ratio-4x3 rounded-4 overflow-hidden shadow-sm border border-secondary" style={{ width: '120px', flexShrink: 0 }}>
          <img 
            src={hospital.image_filename ? `/static/image/${hospital.image_filename}` : exterior} 
            className="w-100 h-100 object-fit-cover" 
            alt={hospital.name}
            onError={(e) => { e.target.src = 'https://images.pexels.com/photos/4386467/pexels-photo-4386467.jpeg?auto=compress&cs=tinysrgb&w=500'; }}
          />
        </div>
        
        <div className="doc-info-main flex-grow-1">
          <div className="doc-name-row d-flex justify-content-between align-items-center">
            <h5 className="doc-name-v2 text-truncate pe-4 text-white mb-1" style={{ fontSize: '1.25rem' }}>{hospital.name}</h5>
            <i className="bi bi-chevron-right doc-card-arrow text-muted"></i>
          </div>
          <div className="doc-meta-row mb-2">
            <span className="doc-meta-item small text-muted">
              <i className="bi bi-geo-alt-fill text-primary me-1"></i> {hospital.location}
            </span>
          </div>
          <div className="doc-rating-row d-flex align-items-center gap-2">
            <div className="stars-v2 text-warning small">
              <i className="bi bi-star-fill"></i>
              <i className="bi bi-star-fill"></i>
              <i className="bi bi-star-fill"></i>
              <i className="bi bi-star-fill"></i>
              {hospital.rating === 'No rating' ? <i className="bi bi-star"></i> : <i className="bi bi-star-half"></i>}
            </div>
            <span className="rating-val-v2 text-white small">{hospital.rating}</span>
          </div>

          <div className="doc-status-v2 mt-2 small text-muted">
            <i className="bi bi-shield-check text-primary me-1"></i> 
            {hospital.facilities ? (
              hospital.id ? hospital.facilities.split(',').slice(0, 2).join(', ') : hospital.facilities
            ) : (
              t.hospitals?.default_facilities || 'Emergency & General Care'
            )}
          </div>

          <div className="mt-3 pt-2 border-top border-secondary d-flex justify-content-between align-items-center">
            <span className="text-muted x-small">{t.hospitals?.open_24_7 || 'Open 24/7'}</span>
            {hospital.id ? (
              <span className="btn btn-outline-primary btn-sm rounded-pill px-3 py-0 x-small">{t.hospitals?.visit_hospital || 'Visit Hospital'}</span>
            ) : (
              <span className="btn btn-outline-info btn-sm rounded-pill px-3 py-0 x-small">{t.hospitals?.view_on_map || 'View on Map'}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Hospitals;
