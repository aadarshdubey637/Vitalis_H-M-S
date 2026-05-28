import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';

const HospitalsList = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const [hospitals, setHospitals] = useState([]);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchHospitals = async (query = '') => {
    setLoading(true);
    try {
      const response = await axios.get(`/api/hospitals?q=${query}`, {
        withCredentials: true
      });
      // Handle both {hospitals: []} and [] response structures
      const data = response.data.hospitals || response.data;
      setHospitals(data);
    } catch (err) {
      setError('Failed to fetch hospitals');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHospitals(searchQuery);
  }, [searchParams]);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/hospitals?q=${searchQuery}`);
  };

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

  if (error) return <div className="container py-5 text-center text-danger"><h3>{error}</h3><Link to="/" className="btn btn-primary mt-3">Go Home</Link></div>;

  return (
    <section className="py-5 min-vh-100" style={{ backgroundColor: 'var(--hms-bg-page)' }}>
      <div className="container">
        <div className="text-center mb-5 animate__animated animate__fadeIn">
          <span className="badge bg-primary-soft-v2 mb-2 fw-semibold px-3 py-2 rounded-pill">{t.hospitals?.explore_badge || 'Explore Facilities'}</span>
          <h2 className="fw-bold mb-2 text-white display-6">{t.hospitals?.title || 'Find a Hospital Near You'}</h2>
          <p className="text-muted mb-4 lead">{t.hospitals?.subtitle || 'Discover top-rated hospitals and book appointments instantly.'}</p>
          
          <div className="row justify-content-center">
            <div className="col-md-8 col-lg-6">
              <form onSubmit={handleSearch} className="position-relative">
                <div className="input-group input-group-lg shadow-lg rounded-pill overflow-hidden border border-secondary">
                  <span className="input-group-text bg-dark border-0 text-muted ps-4">
                    <i className="bi bi-search"></i>
                  </span>
                  <input 
                    type="text" 
                    className="form-control bg-dark border-0 text-white py-3" 
                    placeholder={t.hospitals?.search_placeholder || 'Search by name or location (e.g. Bansal)...'}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary px-5 fw-bold">
                    {t.common?.searching || 'Search'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-5"><div className="spinner-border text-primary" role="status"></div></div>
        ) : (
          <div className="row g-4" id="hospitals-list-container">
            {hospitals.length > 0 ? (
              hospitals.map((hospital, index) => (
                <div key={hospital.id || index} className="col-md-6 col-lg-4 static-hospital">
                  {hospital.id ? (
                    <Link to={`/hospital/${hospital.id}`} className="doctor-card-v2 h-100 animate__animated animate__fadeInUp d-block text-decoration-none">
      <HospitalCardContent hospital={hospital} t={t} image={hospital.image_filename ? `/static/image/${hospital.image_filename}` : hospitalExteriors[index % 8]} />
    </Link>
                  ) : (
                    <a href={`https://www.openstreetmap.org/?mlat=${hospital.lat}&mlon=${hospital.lon}#map=16/${hospital.lat}/${hospital.lon}`} target="_blank" rel="noreferrer" className="doctor-card-v2 h-100 animate__animated animate__fadeInUp d-block text-decoration-none">
                      <HospitalCardContent hospital={hospital} t={t} image={hospitalExteriors[index % 8]} isExternal />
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
        )}
      </div>
    </section>
  );
};

const HospitalCardContent = ({ hospital, t, image, isExternal = false }) => (
  <>
    <div className="doc-card-header align-items-start d-flex">
      <div className="ratio ratio-4x3 rounded-4 overflow-hidden shadow-sm border border-secondary" style={{ width: '120px', flexShrink: 0 }}>
        <img src={image} className="w-100 h-100 object-fit-cover" alt={hospital.name} />
      </div>
      
      <div className="doc-info-main ps-2 flex-grow-1">
        <div className="doc-name-row position-relative">
          <h5 className="doc-name-v2 text-truncate pe-4" style={{ fontSize: '1.25rem' }}>{hospital.name}</h5>
          <i className="bi bi-chevron-right doc-card-arrow position-absolute" style={{ right: 0, top: '5px' }}></i>
        </div>
        <div className="doc-meta-row mb-2">
          <span className="doc-meta-item">
            <i className="bi bi-geo-alt-fill text-primary"></i> {hospital.location}
          </span>
        </div>
        <div className="doc-rating-row">
          <div className="stars-v2">
            <i className="bi bi-star-fill text-warning"></i>
            <i className="bi bi-star-fill text-warning"></i>
            <i className="bi bi-star-fill text-warning"></i>
            <i className="bi bi-star-fill text-warning"></i>
            {hospital.rating === 'No rating' ? <i className="bi bi-star text-warning"></i> : <i className="bi bi-star-half text-warning"></i>}
          </div>
          <span className="rating-val-v2 text-white ms-2">{hospital.rating}</span>
        </div>
      </div>
    </div>

    <div className="doc-status-v2 mt-2">
      <i className="bi bi-shield-check text-primary me-1"></i> 
      {hospital.facilities ? (
        hospital.id ? hospital.facilities.split(',').slice(0, 2).join(', ') : hospital.facilities
      ) : (
        t.hospitals?.default_facilities || 'Emergency & General Care'
      )}
    </div>

    <div className="mt-auto pt-3 border-top border-secondary d-flex justify-content-between align-items-center">
      <span className="text-muted small">{t.hospitals?.open_24_7 || 'Open 24/7'}</span>
      {!isExternal ? (
        <span className="btn btn-outline-primary btn-sm rounded-pill px-4 py-1">{t.hospitals?.visit_hospital || 'Visit Hospital'}</span>
      ) : (
        <span className="btn btn-outline-info btn-sm rounded-pill px-4 py-1">{t.hospitals?.view_on_map || 'View on Map'}</span>
      )}
    </div>
  </>
);

export default HospitalsList;
