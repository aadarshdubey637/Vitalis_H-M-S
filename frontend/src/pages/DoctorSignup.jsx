import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';

const DoctorSignup = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    specialization: '',
    hospital_id: '',
    fees: '500',
    experience: '0',
    timings: '',
    bio: ''
  });
  
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [imageFile, setImageFile] = useState(null);

  useEffect(() => {
    const fetchHospitals = async () => {
      try {
        const response = await axios.get('/doctor/signup', {
          headers: { 'Accept': 'application/json' }
        });
        setHospitals(response.data.hospitals);
      } catch (err) {
        console.error('Failed to fetch hospitals:', err);
      }
    };
    fetchHospitals();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleFileChange = (e) => {
    setImageFile(e.target.files[0]);
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    const data = new FormData();
    Object.keys(formData).forEach(key => {
      data.append(key, formData[key]);
    });
    if (imageFile) {
      data.append('doctor_image', imageFile);
    }

    try {
      const response = await axios.post('/doctor/signup', data, {
        withCredentials: true,
        headers: {
          'Content-Type': 'multipart/form-data',
          'Accept': 'application/json'
        }
      });

      if (response.data.success) {
        setMessage(response.data.message);
        setTimeout(() => {
          navigate('/doctor/login');
        }, 2000);
      } else {
        setError(response.data.message || 'Signup failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'An error occurred during signup. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page py-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-8 col-lg-6">
            <div className="card auth-card shadow-sm">
              <div className="card-body p-4 p-sm-5">
                <div className="text-center mb-4">
                  <i className="bi bi-person-plus fs-1 text-primary"></i>
                  <h3 className="fw-bold mt-2">Doctor Registration</h3>
                  <p className="text-muted">Join our healthcare network</p>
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

                <form onSubmit={handleSignup}>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label small fw-bold">Full Name *</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        name="name" 
                        placeholder="Dr. John Doe" 
                        required 
                        value={formData.name}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label small fw-bold">Email Address *</label>
                      <input 
                        type="email" 
                        className="form-control" 
                        name="email" 
                        placeholder="doctor@example.com" 
                        required 
                        value={formData.email}
                        onChange={handleChange}
                      />
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label small fw-bold">Phone Number *</label>
                      <input 
                        type="tel" 
                        className="form-control" 
                        name="phone" 
                        placeholder="+1 234 567 890" 
                        required 
                        value={formData.phone}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label small fw-bold">Password *</label>
                      <input 
                        type="password" 
                        className="form-control" 
                        name="password" 
                        placeholder="••••••••" 
                        required 
                        value={formData.password}
                        onChange={handleChange}
                      />
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label small fw-bold">Specialization *</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        name="specialization" 
                        placeholder="e.g. Cardiologist" 
                        required 
                        value={formData.specialization}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label small fw-bold">Hospital *</label>
                      <select 
                        className="form-select" 
                        name="hospital_id" 
                        required 
                        value={formData.hospital_id}
                        onChange={handleChange}
                      >
                        <option value="">Select Hospital</option>
                        {hospitals.map(h => (
                          <option key={h.id} value={h.id}>{h.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label small fw-bold">Consultation Fees ($)</label>
                      <input 
                        type="number" 
                        className="form-control" 
                        name="fees" 
                        value={formData.fees}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label small fw-bold">Experience (Years)</label>
                      <input 
                        type="number" 
                        className="form-control" 
                        name="experience" 
                        value={formData.experience}
                        onChange={handleChange}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold">Available Timings</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      name="timings" 
                      placeholder="e.g. Mon-Fri: 9:00 AM - 5:00 PM" 
                      value={formData.timings}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold">Short Bio</label>
                    <textarea 
                      className="form-control" 
                      name="bio" 
                      rows="3" 
                      placeholder="Tell us about your background and expertise..."
                      value={formData.bio}
                      onChange={handleChange}
                    ></textarea>
                  </div>

                  <div className="mb-4">
                    <label className="form-label small fw-bold">Profile Picture</label>
                    <input 
                      type="file" 
                      className="form-control" 
                      accept="image/*"
                      onChange={handleFileChange}
                    />
                  </div>

                  <div className="d-grid gap-2">
                    <button 
                      type="submit" 
                      className="btn btn-primary btn-lg" 
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                          Registering...
                        </>
                      ) : 'Register as Doctor'}
                    </button>
                  </div>

                  <div className="text-center mt-4">
                    <p className="mb-0 text-muted small">
                      Already registered? <Link to="/doctor/login" className="text-primary fw-bold text-decoration-none">Login here</Link>
                    </p>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorSignup;
