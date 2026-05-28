import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';

const HospitalDetail = () => {
  const { id } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  const [hospital, setHospital] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [doctorSearch, setDoctorSearch] = useState('');
  const [newReview, setNewReview] = useState({ rating: 5, comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchHospitalDetail = async () => {
    try {
      const response = await axios.get(`/api/hospital/${id}`, {
        withCredentials: true
      });
      // Handle both nested and flat responses for robustness
      if (response.data.hospital) {
        setHospital(response.data.hospital);
        setDoctors(response.data.doctors || []);
        setReviews(response.data.reviews || []);
      } else {
        setHospital(response.data);
        setDoctors(response.data.doctors || []);
        setReviews(response.data.reviews || []);
      }
    } catch (err) {
      if (err.response && err.response.status === 401) {
        navigate('/login');
      } else {
        setError('Failed to fetch hospital details');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHospitalDetail();
  }, [id]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await axios.post(`/add-review/${id}`, newReview, {
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' }
      });
      setNewReview({ rating: 5, comment: '' });
      fetchHospitalDetail();
      // Close modal manually if needed, or use a state-controlled modal
      document.querySelector('#addReviewModal .btn-close').click();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const filteredDoctors = doctors.filter(doc => 
    doc.name.toLowerCase().includes(doctorSearch.toLowerCase()) || 
    doc.specialization.toLowerCase().includes(doctorSearch.toLowerCase())
  );

  const hospitalExteriors = [
    'https://images.pexels.com/photos/4386467/pexels-photo-4386467.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1',
    'https://images.pexels.com/photos/668298/pexels-photo-668298.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1',
    'https://images.pexels.com/photos/263402/pexels-photo-263402.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1',
    'https://images.pexels.com/photos/3279197/pexels-photo-3279197.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1',
    'https://images.pexels.com/photos/236380/pexels-photo-236380.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'
  ];

  const hospitalInteriors = [
    ['https://images.pexels.com/photos/236380/pexels-photo-236380.jpeg?auto=compress&cs=tinysrgb&w=500', 'https://images.pexels.com/photos/3279197/pexels-photo-3279197.jpeg?auto=compress&cs=tinysrgb&w=500'],
    ['https://images.pexels.com/photos/247786/pexels-photo-247786.jpeg?auto=compress&cs=tinysrgb&w=500', 'https://images.pexels.com/photos/40568/medical-appointment-doctor-healthcare-40568.jpeg?auto=compress&cs=tinysrgb&w=500'],
    ['https://images.pexels.com/photos/127873/pexels-photo-127873.jpeg?auto=compress&cs=tinysrgb&w=500', 'https://images.pexels.com/photos/305565/pexels-photo-305565.jpeg?auto=compress&cs=tinysrgb&w=500'],
    ['https://images.pexels.com/photos/3844581/pexels-photo-3844581.jpeg?auto=compress&cs=tinysrgb&w=500', 'https://images.pexels.com/photos/3952124/pexels-photo-3952124.jpeg?auto=compress&cs=tinysrgb&w=500']
  ];

  if (loading) return <div className="text-center py-5"><div className="spinner-border text-primary" role="status"></div></div>;
  if (error || !hospital) return <div className="container py-5 text-center text-danger"><h3>{error || 'Hospital not found'}</h3><Link to="/hospitals" className="btn btn-primary mt-3">Back to Hospitals</Link></div>;

  const mainImg = hospital.image_filename ? `/static/image/${hospital.image_filename}` : hospitalExteriors[hospital.id % 5];
  const sideImgs = hospitalInteriors[hospital.id % 4];

  return (
    <div style={{ backgroundColor: '#020617' }}>
      <div className="hosp-hero-v2">
        <div className="container">
          <div className="hosp-gallery-v2">
            <div className="gallery-main-v2">
              <img src={mainImg} alt={hospital.name} />
            </div>
            <div className="gallery-side-v2">
              <div className="side-img-v2"><img src={sideImgs[0]} alt={t.hospital_detail?.interior_1 || 'Interior 1'} /></div>
              <div className="side-img-v2"><img src={sideImgs[1]} alt={t.hospital_detail?.interior_2 || 'Interior 2'} /></div>
            </div>
          </div>

          <h1 className="hosp-name-v2 text-white mt-4">{hospital.name}</h1>
          <div className="hosp-loc-v2 text-muted mb-3">
            <i className="bi bi-geo-alt-fill text-primary"></i> {hospital.location}
          </div>

          <div className="hosp-badges-v2 mb-4">
            <span className="badge-v2 multi">{t.hospital_detail?.multi_specialty || 'Multi-Specialty'}</span>
            <span className="badge-v2 icu">{t.hospital_detail?.icu_available || 'ICU Available'}</span>
            <span className="badge-v2 icu">{t.hospital_detail?.pharmacy || 'Pharmacy'}</span>
          </div>

          <div className="hosp-actions-v2 mb-5">
            <Link to="/book" className="btn-book-v2 text-decoration-none">{t.booking?.book_button || 'Book Appointment'}</Link>
            <a href={`tel:${hospital.phone || '000-000-0000'}`} className="btn-call-v2 text-decoration-none">
              <i className="bi bi-telephone-fill"></i> {t.hospital_detail?.call_hospital || 'Call Hospital'}
            </a>
          </div>

          <div className="row g-4 mb-5">
            <div className="col-lg-5">
              <div className="stat-grid-v2">
                <div className="stat-card-v2">
                  <span className="stat-val-v2">{t.hospital_detail?.doctors_count_default || '120+'}</span>
                  <span className="stat-label-v2"><i className="bi bi-person-fill"></i> {t.hospital_detail?.doctors_stat || 'Doctors'}</span>
                </div>
                <div className="stat-card-v2">
                  <span className="stat-val-v2">{t.hospital_detail?.beds_count_default || '300'}</span>
                  <span className="stat-label-v2"><i className="bi bi-bed-fill"></i> {t.hospital_detail?.beds_stat || 'Beds'}</span>
                </div>
                <div className="stat-card-v2">
                  <span className="stat-val-v2">{t.hospital_detail?.emergency_availability_default || '24x7'}</span>
                  <span className="stat-label-v2"><i className="bi bi-shield-fill-plus"></i> {t.hospital_detail?.emergency_stat || 'Emergency'}</span>
                </div>
              </div>
            </div>
            <div className="col-lg-7">
              <div className="about-card-v2">
                <h4 className="about-title-v2">{t.hospital_detail?.about_facility || 'About this Facility'}</h4>
                <p className="text-muted mb-0" style={{ lineHeight: '1.8' }}>
                  {hospital.description || (t.hospital_detail?.default_description ? t.hospital_detail.default_description.replace('{name}', hospital.name) : `${hospital.name} is a premier healthcare institution providing world-class medical services.`)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <section className="py-5" style={{ backgroundColor: '#020617' }}>
        <div className="container">
          <div className="row g-4 reviews-map-row">
            <div className="col-lg-5">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h4 className="fw-bold mb-0 text-white">{t.hospital_detail?.patient_reviews || 'Patient Reviews'}</h4>
                <button className="btn btn-link text-primary p-0 text-decoration-none small" data-bs-toggle="modal" data-bs-target="#addReviewModal">
                  {t.hospital_detail?.write_review || 'Write a Review'} <i className="bi bi-chevron-right small"></i>
                </button>
              </div>

              <div className="d-flex flex-column gap-3">
                {reviews.length > 0 ? (
                  reviews.slice(0, 3).map(review => (
                    <div key={review.id} className="review-card-v2">
                      <div className="review-header-v2">
                        <div className="review-rating-v2">
                          <i className="bi bi-hand-thumbs-up-fill"></i>
                          {review.rating}
                        </div>
                        <div className="review-stars-v2">
                          {[...Array(5)].map((_, i) => (
                            <i key={i} className={`bi bi-star${i < review.rating ? '-fill' : ''}`}></i>
                          ))}
                        </div>
                      </div>
                      <p className="review-comment-v2">"{review.comment}"</p>
                      <div className="reviewer-info-v2">
                        <img src={`https://ui-avatars.com/api/?name=${review.user_name}&background=22c1dc&color=fff`} className="reviewer-img-v2" alt="User" />
                        <div>
                          <div className="reviewer-name-v2 text-white">{review.user_name}</div>
                          <div className="review-date-v2">{review.created_at}</div>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="review-card-v2 text-center py-5">
                    <p className="text-muted mb-0">{t.hospital_detail?.no_reviews || 'No reviews yet.'}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="col-lg-7">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h4 className="fw-bold mb-0 text-white">{t.hospital_detail?.hospital_location || 'Hospital Location'}</h4>
                <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(hospital.name + ' ' + hospital.location)}`} target="_blank" rel="noreferrer" className="text-primary small text-decoration-none">
                  {t.hospital_detail?.get_directions || 'Get Directions'} <i className="bi bi-geo-alt-fill small"></i>
                </a>
              </div>
              <div className="map-container-v2">
                <iframe 
                  src={`https://www.google.com/maps?q=${encodeURIComponent(hospital.name + ' ' + hospital.location)}&output=embed`}
                  allowFullScreen="" 
                  loading="lazy"
                  title="Hospital Map">
                </iframe>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 gap-3">
              <h3 className="fw-bold mb-0 text-white">{t.hospital_detail?.top_specialists || 'Our Top Specialists'}</h3>
              <div className="position-relative" style={{ minWidth: '300px' }}>
                <i className="bi bi-search position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                <input 
                  type="text" 
                  className="form-control bg-dark border-secondary text-white rounded-pill ps-5 py-2" 
                  placeholder={t.hospital_detail?.search_placeholder || 'Search doctor by name or specialty...'}
                  value={doctorSearch}
                  onChange={(e) => setDoctorSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="row g-4 mt-2" id="doctorsContainer">
              {filteredDoctors.length > 0 ? (
                filteredDoctors.map((doctor, index) => (
                  <div key={doctor.id} className="col-md-6 doctor-item-card">
                    <Link to={`/doctor/${doctor.id}`} className="doctor-card-v2-horizontal shadow-sm h-100 text-decoration-none">
                      <div className="doc-card-header-v2-horizontal d-flex">
                        <div className="doc-img-circle-container me-3">
                          <img 
                            src={doctor.image_filename ? `/static/image/${doctor.image_filename}` : `https://ui-avatars.com/api/?name=${doctor.name}&background=random`} 
                            className="doc-img-circle-v2" 
                            alt={doctor.name} 
                          />
                        </div>
                        
                        <div className="doc-info-main-v2 flex-grow-1">
                          <div className="doc-name-row-v2 d-flex justify-content-between">
                            <h5 className="doc-name-v2-new text-white mb-1">{doctor.name}</h5>
                            <i className="bi bi-chevron-right doc-card-arrow-v2 text-muted"></i>
                          </div>
                          <div className="doc-meta-row-v2 mb-2">
                            <span className="doc-meta-item text-muted small me-3">
                              <i className="bi bi-person-badge text-primary"></i> {doctor.specialization}
                            </span>
                          </div>
                          <div className="doc-rating-row-v2 d-flex align-items-center">
                            <div className="stars-v2 text-warning me-2">
                              <i className="bi bi-star-fill"></i>
                              <i className="bi bi-star-fill"></i>
                              <i className="bi bi-star-fill"></i>
                              <i className="bi bi-star-fill"></i>
                              <i className="bi bi-star-half"></i>
                            </div>
                            <span className="rating-val-v2 text-white small">4.5</span>
                          </div>
                        </div>
                      </div>

                      <div className="doc-status-v2-new mt-2 small">
                        {doctor.available ? (
                          <><i className="bi bi-check-circle-fill text-success"></i> {t.doctors?.available_remotely || 'Available Remotely'}</>
                        ) : (
                          <span className="text-danger"><i className="bi bi-x-circle-fill"></i> {t.doctors?.currently_unavailable || 'Currently Unavailable'}</span>
                        )}
                      </div>
                    </Link>
                  </div>
                ))
              ) : (
                <div className="col-12 text-center py-5">
                  <div className="p-5 bg-dark rounded-4 border border-secondary border-dashed">
                    <i className="bi bi-search fs-1 text-muted mb-3 d-block"></i>
                    <h5 className="text-white">{t.doctors?.no_doctors_found || 'No doctors found matching your search.'}</h5>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Add Review Modal */}
      <div className="modal fade" id="addReviewModal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content bg-auth-card border-soft">
            <div className="modal-header border-soft">
              <h5 className="modal-title text-white">{t.hospital_detail?.share_experience || 'Share Your Experience'}</h5>
              <button type="button" className="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <form onSubmit={handleReviewSubmit}>
              <div className="modal-body">
                <div className="mb-4">
                  <label className="form-label text-muted small d-block mb-2">{t.hospital_detail?.rate_visit || 'Rate your visit'}</label>
                  <div className="star-rating d-flex flex-row-reverse justify-content-start">
                    {[5, 4, 3, 2, 1].map(num => (
                      <React.Fragment key={num}>
                        <input 
                          type="radio" 
                          id={`star${num}`} 
                          name="rating" 
                          value={num} 
                          checked={newReview.rating === num}
                          onChange={() => setNewReview({...newReview, rating: num})}
                          className="d-none"
                        />
                        <label htmlFor={`star${num}`} className={`bi bi-star${newReview.rating >= num ? '-fill' : ''} fs-4 text-warning cursor-pointer px-1`}></label>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label text-muted small">{t.hospital_detail?.your_comment || 'Your Comment'}</label>
                  <textarea 
                    className="form-control bg-dark border-secondary text-white" 
                    rows="4" 
                    placeholder={t.hospital_detail?.comment_placeholder || 'How was your experience?'}
                    value={newReview.comment}
                    onChange={(e) => setNewReview({...newReview, comment: e.target.value})}
                    required
                  ></textarea>
                </div>
              </div>
              <div className="modal-footer border-soft">
                <button type="button" className="btn btn-secondary btn-sm rounded-pill px-3" data-bs-dismiss="modal">{t.common?.cancel || 'Cancel'}</button>
                <button type="submit" className="btn btn-primary btn-sm rounded-pill px-4" disabled={submittingReview}>
                  {submittingReview ? 'Submitting...' : (t.hospital_detail?.submit_review || 'Submit Review')}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HospitalDetail;
