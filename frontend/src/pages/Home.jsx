import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';
import { Link } from 'react-router-dom';

const Home = () => {
  const { t } = useTranslation();
  const [hospitals, setHospitals] = useState([]);

  useEffect(() => {
    const fetchHospitals = async () => {
      try {
        const response = await axios.get('/api/hospitals');
        setHospitals(response.data.slice(0, 4));
      } catch (error) {
        console.error('Error fetching hospitals:', error);
      }
    };
    fetchHospitals();
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="hero-landing position-relative overflow-hidden">
        <div className="container py-5">
          <div className="row align-items-center gy-5">
            <div className="col-lg-6">
              <span className="badge bg-light text-primary mb-3 fw-semibold small">
                {t.common?.vitalis_healthcare || 'Vitalis Healthcare'}
              </span>
              <h1 className="mb-3" dangerouslySetInnerHTML={{ __html: t.home?.hero_title_v2 || 'Your Health, <br><span class="text-white">Our Priority</span>' }}>
              </h1>
              <p className="lead mb-4">
                {t.home?.hero_subtitle_v2 || 'Experience world-class healthcare with Vitalis. Book appointments, find top hospitals, and consult with expert doctors all in one place.'}
              </p>
              <div className="d-flex flex-wrap gap-2">
                <Link to="/hospitals" className="btn btn-light btn-lg">
                  <i className="bi bi-building me-2"></i>{t.home?.find_hospitals || 'Find Hospitals'}
                </Link>
                <Link to="/doctors" className="btn btn-outline-light btn-lg">
                  {t.home?.find_doctors || 'Find Doctors'}
                </Link>
              </div>
            </div>

            <div className="col-lg-6 d-flex justify-content-lg-end align-items-end">
              <div className="hero-illustration-cutout position-relative">
                <img
                  src="/static/image/doctor_team.png"
                  alt={t.home?.hero_img_alt || 'Medical Professionals'}
                  className="img-fluid hero-doc-cutout"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Top Hospitals Section */}
      <section className="py-5" style={{ background: 'linear-gradient(180deg, #020617 0%, #0b1220 100%)', borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
        <div className="container">
          <div className="text-center mb-5">
            <span className="badge bg-primary-soft-v2 text-primary mb-2 fw-semibold px-3 py-2 rounded-pill">{t.home?.top_rated || 'Top Rated'}</span>
            <h2 className="fw-bold mb-2 text-white">{t.home?.discover_top_hospitals || 'Discover Top Hospitals'}</h2>
            <p className="text-muted mb-0">{t.home?.discover_hospitals_subtitle || 'Find the best healthcare facilities in your area.'}</p>
          </div>
          <div className="row g-4">
            {hospitals.map(hospital => (
              <div key={hospital.id} className="col-sm-6 col-md-3">
                <div className="hospital-card-premium h-100">
                  <div className="ratio ratio-16x9">
                    <img 
                      src={hospital.image_filename ? `/static/image/${hospital.image_filename}` : "https://images.pexels.com/photos/4386467/pexels-photo-4386467.jpeg?auto=compress&cs=tinysrgb&w=500"} 
                      className="card-img-top object-fit-cover" 
                      alt={hospital.name} 
                    />
                  </div>
                  <div className="card-body p-3">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <h6 className="fw-bold mb-0 text-truncate text-white">{hospital.name}</h6>
                      <div className="hosp-rating-badge">
                        <i className="bi bi-star-fill me-1"></i>{hospital.rating}
                      </div>
                    </div>
                    <p className="text-muted x-small mb-3 text-truncate">
                      <i className="bi bi-geo-alt me-1 text-primary"></i>{hospital.location}
                    </p>
                    <Link to={`/hospital/${hospital.id}`} className="btn btn-primary btn-sm rounded-pill w-100">{t.hospitals?.view_details || 'View Details'}</Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="text-center mt-5">
            <Link to="/hospitals" className="btn btn-primary rounded-pill px-5 py-2 fw-bold shadow-sm">{t.home?.view_all_hospitals || 'View All Hospitals'}</Link>
          </div>
        </div>
      </section>

      {/* Health Stats Section */}
      <section className="py-5 section-intro">
        <div className="container">
          <div className="intro-card rounded-4 shadow-lg p-4 p-md-5 overflow-hidden position-relative">
            <div className="position-absolute top-0 end-0 p-5 opacity-10">
              <i className="bi bi-heart-pulse-fill" style={{ fontSize: '15rem' }}></i>
            </div>
            
            <div className="row align-items-center gy-4 position-relative">
              <div className="col-md-7">
                <span className="badge bg-primary text-white mb-3 fw-semibold px-3 py-2 rounded-pill">
                  {t.home?.health_priority_badge || 'Health First'}
                </span>
                <h2 className="fw-bold mb-4 display-5">{t.home?.healthcare_understands_title || 'Healthcare That Understands You'}</h2>
                <p className="mb-4 text-intro lead" dangerouslySetInnerHTML={{ __html: t.home?.healthcare_understands_desc || 'We provide comprehensive healthcare services tailored to your needs. Our network of hospitals and doctors is dedicated to your well-being.' }}>
                </p>
                
                <div className="row g-4 mb-4">
                  <div className="col-6 col-md-4">
                    <div className="stat-item">
                      <h3 className="fw-bold text-primary mb-0">24/7</h3>
                      <p className="text-muted small mb-0">{t.home?.stat_expert_support || 'Expert Support'}</p>
                    </div>
                  </div>
                  <div className="col-6 col-md-4">
                    <div className="stat-item">
                      <h3 className="fw-bold text-primary mb-0">15k+</h3>
                      <p className="text-muted small mb-0">{t.home?.stat_happy_patients || 'Happy Patients'}</p>
                    </div>
                  </div>
                  <div className="col-6 col-md-4">
                    <div className="stat-item">
                      <h3 className="fw-bold text-primary mb-0">150+</h3>
                      <p className="text-muted small mb-0">{t.home?.stat_top_doctors || 'Top Doctors'}</p>
                    </div>
                  </div>
                </div>

                <div className="d-flex flex-wrap gap-3">
                  <div className="d-flex align-items-center gap-2 bg-light p-3 rounded-3 border">
                    <i className="bi bi-shield-check-fill text-success fs-3"></i>
                    <div>
                      <h6 className="mb-0 fw-bold">{t.home?.safe_secure_title || 'Safe & Secure'}</h6>
                      <p className="mb-0 x-small text-muted text-dark">{t.home?.safe_secure_desc || 'Your data is protected.'}</p>
                    </div>
                  </div>
                  <div className="d-flex align-items-center gap-2 bg-light p-3 rounded-3 border">
                    <i className="bi bi-lightning-charge-fill text-warning fs-3"></i>
                    <div>
                      <h6 className="mb-0 fw-bold">{t.home?.fast_booking_title || 'Fast Booking'}</h6>
                      <p className="mb-0 x-small text-muted text-dark">{t.home?.fast_booking_desc || 'Book in seconds.'}</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="col-md-5">
                <div className="position-relative">
                  <div className="ratio ratio-1x1 rounded-4 overflow-hidden shadow-lg border border-5 border-white">
                    <img src="https://images.pexels.com/photos/40568/medical-appointment-doctor-healthcare-40568.jpeg?auto=compress&cs=tinysrgb&w=800" className="w-100 h-100 object-fit-cover" alt="Modern Healthcare" />
                  </div>
                  <div className="position-absolute bottom-0 start-0 translate-middle-x mb-4 ms-4 bg-white p-3 rounded-3 shadow-lg border-start border-primary border-4 d-none d-lg-block">
                    <div className="d-flex align-items-center gap-2">
                      <div className="bg-primary-subtle p-2 rounded-circle">
                        <i className="bi bi-calendar-check text-primary"></i>
                      </div>
                      <div>
                        <p className="mb-0 x-small text-muted">{t.home?.next_slot_label || 'Next Slot'}</p>
                        <h6 className="mb-0 fw-bold text-dark">{t.home?.next_slot_value || 'Tomorrow, 10:00 AM'}</h6>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Care Journey Section */}
      <section className="py-5 position-relative" style={{ background: '#020617' }}>
        <div className="container">
          <div className="row align-items-center gy-5">
            <div className="col-lg-5">
              <span className="badge bg-primary-soft-v2 text-primary mb-3 fw-semibold px-3 py-2 rounded-pill">{t.home?.expert_process_badge || 'Expert Process'}</span>
              <h2 className="fw-bold mb-4 text-white display-5">{t.home?.smarter_way_title || 'A Smarter Way to'} <span className="text-primary">{t.home?.stay_healthy_span || 'Stay Healthy'}</span></h2>
              <p className="text-muted mb-5 lead">{t.home?.smarter_way_desc || 'We’ve simplified the healthcare journey so you can focus on what matters most—your health.'}</p>
              
              <div className="care-steps-list">
                <div className="care-step-item d-flex gap-4 mb-5">
                  <div className="step-icon-v3 bg-primary-soft-v2 rounded-4 d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '60px', height: '60px' }}>
                    <i className="bi bi-robot text-primary fs-3"></i>
                  </div>
                  <div>
                    <h5 className="text-white fw-bold mb-2">{t.home?.step_ai_title || 'AI Symptom Checker'}</h5>
                    <p className="text-muted small mb-0">{t.home?.step_ai_desc || 'Get instant health insights with our AI-powered assistant.'}</p>
                  </div>
                </div>

                <div className="care-step-item d-flex gap-4 mb-5">
                  <div className="step-icon-v3 bg-info-soft-v2 rounded-4 d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '60px', height: '60px' }}>
                    <i className="bi bi-geo-alt-fill text-info fs-3"></i>
                  </div>
                  <div>
                    <h5 className="text-white fw-bold mb-2">{t.home?.step_hospitals_title || 'Find Hospitals'}</h5>
                    <p className="text-muted small mb-0">{t.home?.step_hospitals_desc || 'Locate the best hospitals near you in seconds.'}</p>
                  </div>
                </div>

                <div className="care-step-item d-flex gap-4">
                  <div className="step-icon-v3 bg-success-soft-v2 rounded-4 d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '60px', height: '60px' }}>
                    <i className="bi bi-calendar-check-fill text-success fs-3"></i>
                  </div>
                  <div>
                    <h5 className="text-white fw-bold mb-2">{t.home?.step_appointment_title || 'Book Appointment'}</h5>
                    <p className="text-muted small mb-0">{t.home?.step_appointment_desc || 'Schedule visits with top-rated specialists instantly.'}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-lg-7">
              <div className="position-relative ps-lg-5">
                <div className="medical-collage rounded-5 overflow-hidden shadow-2xl border border-secondary border-opacity-25 bg-dark p-2">
                  <div className="row g-2">
                    <div className="col-8">
                      <img src="https://images.pexels.com/photos/3825539/pexels-photo-3825539.jpeg?auto=compress&cs=tinysrgb&w=800" className="img-fluid rounded-4 h-100 object-fit-cover shadow-sm" alt="Modern Surgery" />
                    </div>
                    <div className="col-4">
                      <div className="d-flex flex-column gap-2 h-100">
                        <img src="https://images.pexels.com/photos/3938022/pexels-photo-3938022.jpeg?auto=compress&cs=tinysrgb&w=800" className="img-fluid rounded-4 h-50 object-fit-cover shadow-sm" alt="Doctor Consultation" />
                        <img src="https://images.pexels.com/photos/305565/pexels-photo-305565.jpeg?auto=compress&cs=tinysrgb&w=800" className="img-fluid rounded-4 h-50 object-fit-cover shadow-sm" alt="Laboratory" />
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="position-absolute top-0 start-0 translate-middle mt-5 ms-5 bg-white p-3 rounded-4 shadow-2xl d-none d-xl-block">
                  <div className="text-center">
                    <div className="h3 fw-bold text-primary mb-0">99%</div>
                    <div className="x-small text-muted fw-bold text-dark">{t.home?.success_rate_label || 'Success Rate'}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
