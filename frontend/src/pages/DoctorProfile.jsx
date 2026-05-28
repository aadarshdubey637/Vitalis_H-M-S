import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';

const DoctorProfile = () => {
  const { doctorId } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  const [doctor, setDoctor] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDoctorProfile = async () => {
      try {
        const response = await axios.get(`/api/doctor/${doctorId}`, {
          withCredentials: true,
          headers: { 'Accept': 'application/json' }
        });
        // Handle both nested and flat responses for robustness
        if (response.data.doctor) {
          setDoctor(response.data.doctor);
          setServices(response.data.services || []);
        } else {
          setDoctor(response.data);
          setServices(response.data.services || []);
        }
      } catch (err) {
        if (err.response && err.response.status === 401) {
          navigate('/login');
        } else {
          setError('Failed to fetch doctor profile');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchDoctorProfile();
  }, [doctorId, navigate]);

  if (loading) return <div className="text-center py-5"><div className="spinner-border text-primary" role="status"></div></div>;
  if (error || !doctor) return <div className="container py-5 text-center text-danger"><h3>{error || 'Doctor not found'}</h3><Link to="/hospitals" className="btn btn-primary mt-3">Back to Hospitals</Link></div>;

  const placeholders = [
    'https://img.freepik.com/free-photo/portrait-hansome-young-male-doctor-man_171337-5068.jpg',
    'https://img.freepik.com/free-photo/smiling-female-doctor-with-medical-records-hospital-corridor_107420-63506.jpg'
  ];

  const profileImg = doctor.image_filename ? `/static/image/${doctor.image_filename}` : placeholders[0];

  return (
    <div className="container py-5">
      <div className="row g-5">
        {/* Left Column: Doctor Info & Services */}
        <div className="col-lg-8">
          {/* Profile Header */}
          <div className="d-flex align-items-center mb-5">
            <div className="doc-profile-img-container me-4">
              <img 
                src={profileImg} 
                className="rounded-circle shadow-sm" 
                style={{ width: '120px', height: '120px', object_fit: 'cover', border: '4px solid var(--hms-primary)' }}
                alt={doctor.name}
              />
            </div>
            <div>
              <h2 className="fw-bold text-white mb-1">Dr. {doctor.name}</h2>
              <p className="text-primary fw-bold mb-2">{doctor.specialization}</p>
              <div className="d-flex flex-column gap-1 text-muted small">
                <span><i className="bi bi-geo-alt me-2"></i>{doctor.hospital?.location || t.doctor_profile?.main_medical_hub || 'Main Medical Hub'}</span>
                <span><i className="bi bi-envelope me-2"></i>{doctor.name.toLowerCase().replace(' ', '.')}{t.doctor_profile?.default_email_domain || '@medical.com'}</span>
                <span><i className="bi bi-telephone me-2"></i>{t.doctor_profile?.default_phone || '(907) 555-0101'}</span>
              </div>
              <div className="stars-v2 mt-2">
                {[...Array(5)].map((_, i) => (
                  <i key={i} className="bi bi-star-fill text-warning"></i>
                ))}
              </div>
            </div>
          </div>

          {/* Short Bio */}
          <div className="mb-5">
            <h5 className="fw-bold text-white mb-3">{t.doctor_profile?.short_bio || 'Short Bio'}</h5>
            <div className="text-muted small lh-lg">
              {doctor.bio ? (
                doctor.bio
              ) : (
                <ul className="ps-3">
                  <li className="mb-2">
                    {t.doctor_profile?.positive_feedback_label || 'Positive Feedback'}: "{t.doctor_profile?.default_positive_feedback ? t.doctor_profile.default_positive_feedback.replace('{name}', doctor.name) : `Dr. ${doctor.name} was excellent at explaining my condition in simple terms, which helped me understand my treatment options better.`}"
                  </li>
                  <li>
                    {t.doctor_profile?.constructive_feedback_label || 'Constructive Feedback'}: "{t.doctor_profile?.default_constructive_feedback ? t.doctor_profile.default_constructive_feedback.replace('{name}', doctor.name) : `I found it a bit challenging to reach out to Dr. ${doctor.name} with questions between appointments. It would be helpful if there were more accessible communication channels.`}"
                  </li>
                </ul>
              )}
              <a href="#" className="text-primary text-decoration-none fw-bold small" onClick={(e) => e.preventDefault()}>
                {t.common?.read_more || 'Read more'}
              </a>
            </div>
          </div>

          {/* Services & Price List */}
          <div className="mb-4">
            <div className="d-flex align-items-center gap-2 mb-3">
              <div className="bg-primary bg-opacity-10 p-2 rounded-circle text-primary">
                <i className="bi bi-info-circle"></i>
              </div>
              <h5 className="fw-bold text-white mb-0">{t.doctor_profile?.services_price_list || 'Services and price list'}</h5>
            </div>
            
            <div className="list-group list-group-flush border-top border-secondary border-opacity-25">
              {services.map((service, index) => (
                <div key={index} className="list-group-item bg-transparent border-bottom border-secondary border-opacity-25 px-0 py-3 d-flex justify-content-between align-items-center">
                  <span className="text-muted">{service.name}</span>
                  <span className="text-white fw-bold">₹{service.price}</span>
                </div>
              ))}
            </div>
            <a href="#" className="text-primary text-decoration-none fw-bold small mt-3 d-inline-block" onClick={(e) => e.preventDefault()}>
              {t.common?.read_more || 'Read more'}
            </a>
          </div>
        </div>

        {/* Right Column: Stats & Booking */}
        <div className="col-lg-4">
          <div className="card bg-auth-card border-secondary shadow-lg rounded-4 overflow-hidden">
            <div className="card-body p-4">
              <h5 className="fw-bold text-white mb-4">{t.doctor_profile?.about_doctor || 'About the doctor'}</h5>
              
              <div className="d-flex align-items-start gap-3 mb-4">
                <div className="text-primary fs-4"><i className="bi bi-geo-alt"></i></div>
                <div>
                  <h6 className="text-white mb-1 fw-bold">
                    {t.doctor_profile?.years_experience ? t.doctor_profile.years_experience.replace('{experience}', doctor.experience) : `${doctor.experience} years of experience`}
                  </h6>
                  <p className="text-muted x-small mb-0">
                    At {doctor.hospital?.name || t.doctor_profile?.general_medical_clinic || 'General Medical Clinic'}
                  </p>
                </div>
              </div>

              <div className="d-flex align-items-start gap-3 mb-4">
                <div className="text-primary fs-4"><i className="bi bi-chat-dots"></i></div>
                <div>
                  <h6 className="text-white mb-1 fw-bold">
                    {t.doctor_profile?.recommend_rate ? t.doctor_profile.recommend_rate.replace('{rate}', doctor.recommendation_rate) : `${doctor.recommendation_rate}% Recommend`}
                  </h6>
                  <p className="text-muted x-small mb-0">
                    {t.doctor_profile?.recommend_desc ? t.doctor_profile.recommend_desc.replace('{count}', '358') : '358 patients would recommend this doctor to their friends and family'}
                  </p>
                </div>
              </div>

              <div className="d-flex align-items-start gap-3 mb-4">
                <div className="text-primary fs-4"><i className="bi bi-person-plus"></i></div>
                <div>
                  <h6 className="text-white mb-1 fw-bold">{t.doctor_profile?.online_consultations || 'Online consultations'}</h6>
                  <p className="text-muted x-small mb-0">{t.doctor_profile?.consultation_desc || 'The consultation is possible on site and online'}</p>
                </div>
              </div>

              <div className="mt-5">
                {doctor.available ? (
                  <Link to={`/book?doctor_id=${doctor.id}`} className="btn btn-primary w-100 rounded-pill py-3 fw-bold text-decoration-none">
                    {t.doctor_profile?.book_now || 'Book an appointment now'} <i className="bi bi-arrow-right ms-2"></i>
                  </Link>
                ) : (
                  <button className="btn btn-outline-secondary w-100 rounded-pill py-3 fw-bold" disabled>
                    {t.doctors?.currently_unavailable || 'Currently Unavailable'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorProfile;
