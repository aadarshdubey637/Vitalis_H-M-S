import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';

const RegisterHospital = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    location: '',
    license_number: '',
    facilities: '',
    description: ''
  });

  const [licenseImage, setLicenseImage] = useState(null);
  const [hospitalImages, setHospitalImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [statusLicense, setStatusLicense] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleFileChange = (e) => {
    if (e.target.name === 'license_image') {
      setLicenseImage(e.target.files[0]);
    } else if (e.target.name === 'hospital_images') {
      setHospitalImages(Array.from(e.target.files));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    const data = new FormData();
    Object.keys(formData).forEach(key => {
      data.append(key, formData[key]);
    });
    if (licenseImage) {
      data.append('license_image', licenseImage);
    }
    hospitalImages.forEach(img => {
      data.append('hospital_images', img);
    });

    try {
      const response = await axios.post('/register-hospital', data, {
        withCredentials: true,
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        setMessage(response.data.message);
        setTimeout(() => {
          navigate(`/hospital-status/${response.data.license_number}`);
        }, 2000);
      } else {
        setError(response.data.message || 'Registration failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'An error occurred during registration. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckStatus = () => {
    if (statusLicense.trim()) {
      navigate(`/hospital-status/${statusLicense.trim()}`);
    } else {
      alert(t.register_hospital?.enter_license_alert || 'Please enter a license number.');
    }
  };

  return (
    <div className="auth-page py-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-8">
            <div className="card auth-card">
              <div className="card-body p-4 p-sm-5">
                <div className="text-center mb-5">
                  <i className="bi bi-building-add fs-1 text-primary"></i>
                  <h2 className="fw-bold mt-2 text-white">{t.register_hospital?.title || 'Hospital Registration'}</h2>
                  <p className="text-muted">{t.register_hospital?.join_network || 'Register your facility to join our medical network'}</p>
                </div>

                {error && (
                  <div className="alert alert-danger alert-dismissible fade show" role="alert">
                    {error}
                    <button type="button" className="btn-close" onClick={() => setError('')}></button>
                  </div>
                )}

                {message && (
                  <div className="alert alert-success alert-dismissible fade show" role="alert">
                    {message}
                    <button type="button" className="btn-close" onClick={() => setMessage('')}></button>
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  <div className="row g-4">
                    <div className="col-md-6">
                      <label className="form-label small fw-bold text-muted">{t.register_hospital?.hospital_name_label || 'Hospital Name *'}</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        name="name" 
                        placeholder={t.register_hospital?.hospital_name_placeholder || 'e.g. City General Hospital'} 
                        required 
                        value={formData.name}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-bold text-muted">{t.register_hospital?.contact_number_label || 'Contact Number *'}</label>
                      <input 
                        type="tel" 
                        className="form-control" 
                        name="phone" 
                        placeholder={t.register_hospital?.contact_number_placeholder || 'e.g. +91 9876543210'} 
                        required 
                        value={formData.phone}
                        onChange={handleChange}
                      />
                    </div>
                    
                    <div className="col-12">
                      <label className="form-label small fw-bold text-muted">{t.register_hospital?.address_label || 'Full Address *'}</label>
                      <textarea 
                        className="form-control" 
                        name="location" 
                        rows="2" 
                        placeholder={t.register_hospital?.address_placeholder || 'Complete address of the hospital'} 
                        required 
                        value={formData.location}
                        onChange={handleChange}
                      ></textarea>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small fw-bold text-muted">{t.register_hospital?.license_number_label || 'License Number *'}</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        name="license_number" 
                        placeholder={t.register_hospital?.license_number_placeholder || 'State/National License ID'} 
                        required 
                        value={formData.license_number}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-bold text-muted">{t.register_hospital?.facilities_label || 'Facilities (Comma separated)'}</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        name="facilities" 
                        placeholder={t.register_hospital?.facilities_placeholder || 'e.g. ICU, Emergency, Pharmacy, Blood Bank'} 
                        value={formData.facilities}
                        onChange={handleChange}
                      />
                    </div>

                    <div className="col-12">
                      <label className="form-label small fw-bold text-muted">{t.register_hospital?.about_label || 'About the Hospital'}</label>
                      <textarea 
                        className="form-control" 
                        name="description" 
                        rows="3" 
                        placeholder={t.register_hospital?.about_placeholder || 'Brief overview of services and history'} 
                        value={formData.description}
                        onChange={handleChange}
                      ></textarea>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label small fw-bold text-muted">{t.register_hospital?.license_doc_label || 'License Document (Image/PDF) *'}</label>
                      <input 
                        type="file" 
                        className="form-control" 
                        name="license_image" 
                        accept="image/*,.pdf" 
                        required 
                        onChange={handleFileChange}
                      />
                      <div className="form-text x-small text-muted">{t.register_hospital?.license_doc_hint || 'Upload a clear copy of your medical license.'}</div>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-bold text-muted">{t.register_hospital?.hospital_images_label || 'Hospital Images (Multiple)'}</label>
                      <input 
                        type="file" 
                        className="form-control" 
                        name="hospital_images" 
                        accept="image/*" 
                        multiple 
                        onChange={handleFileChange}
                      />
                      <div className="form-text x-small text-muted">{t.register_hospital?.hospital_images_hint || 'Select one or more photos of your facility.'}</div>
                    </div>
                  </div>

                  <div className="d-grid mt-5">
                    <button 
                      type="submit" 
                      className="btn btn-primary py-3 fw-bold shadow-sm"
                      disabled={loading}
                    >
                      {loading ? (
                        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                      ) : (
                        t.register_hospital?.submit_button || 'Submit Registration Request'
                      )}
                    </button>
                  </div>
                </form>

                <div className="mt-4 text-center">
                  <p className="small text-muted mb-0">
                    {t.register_hospital?.already_registered || 'Already registered?'} 
                    <button 
                      onClick={() => setShowStatusModal(true)} 
                      className="btn btn-link text-primary text-decoration-none fw-bold p-0 ms-1 border-0"
                      style={{ verticalAlign: 'baseline' }}
                    >
                      {t.register_hospital?.check_status || 'Check Status'}
                    </button>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Check Status Modal */}
      {showStatusModal && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1" aria-hidden="true">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content bg-auth-card border-secondary">
              <div className="modal-header border-secondary">
                <h5 className="modal-title text-white">{t.register_hospital?.check_status_modal_title || 'Check Registration Status'}</h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setShowStatusModal(false)}></button>
              </div>
              <div className="modal-body p-4">
                <p className="text-muted small mb-4">{t.register_hospital?.check_status_modal_desc || 'Enter your License Number to track your approval status.'}</p>
                <div className="input-group">
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder={t.register_hospital?.enter_license_placeholder || 'Enter License Number'} 
                    value={statusLicense}
                    onChange={(e) => setStatusLicense(e.target.value)}
                  />
                  <button className="btn btn-primary" type="button" onClick={handleCheckStatus}>{t.register_hospital?.track_button || 'Track'}</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RegisterHospital;
