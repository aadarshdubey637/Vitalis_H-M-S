import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';

const DoctorLogin = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    login_id: '',
    password: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await axios.post('/doctor/login', formData, {
        withCredentials: true,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      if (response.data.success) {
        navigate('/doctor/dashboard');
      } else {
        setError(response.data.message || 'Login failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'An error occurred during login. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page py-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-5">
            <div className="card auth-card shadow-lg border-secondary border-opacity-25 rounded-4 p-4 p-md-5">
              <div className="text-center mb-5">
                <div className="bg-primary bg-opacity-10 d-inline-flex p-3 rounded-circle text-primary mb-3">
                  <i className="bi bi-person-badge fs-1"></i>
                </div>
                <h2 className="fw-bold text-white">{t.doctor_login?.title || 'Doctor Portal'}</h2>
                <p className="text-muted">{t.doctor_login?.subtitle || 'Secure login for medical staff'}</p>
              </div>

              {error && (
                <div className="alert alert-danger alert-dismissible fade show" role="alert">
                  {error}
                  <button type="button" className="btn-close" onClick={() => setError('')}></button>
                </div>
              )}

              <form onSubmit={handleLogin}>
                <div className="mb-4">
                  <label className="form-label text-muted small fw-bold">{t.doctor_login?.login_id_label || 'EMAIL OR PHONE'}</label>
                  <input 
                    type="text" 
                    name="login_id" 
                    className="form-control bg-dark border-secondary text-white rounded-pill px-4 py-2" 
                    placeholder="doctor@example.com" 
                    required 
                    value={formData.login_id}
                    onChange={handleChange}
                  />
                </div>
                
                <div className="mb-5">
                  <label className="form-label text-muted small fw-bold">{t.doctor_login?.password_label || 'PASSWORD'}</label>
                  <input 
                    type="password" 
                    name="password" 
                    className="form-control bg-dark border-secondary text-white rounded-pill px-4 py-2" 
                    placeholder="Your secret password" 
                    required 
                    value={formData.password}
                    onChange={handleChange}
                  />
                </div>

                <div className="d-grid mb-4">
                  <button 
                    type="submit" 
                    className="btn btn-primary rounded-pill py-3 fw-bold shadow-sm"
                    disabled={loading}
                  >
                    {loading ? (
                      <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                    ) : (
                      t.doctor_login?.login_btn || 'Login to Dashboard'
                    )}
                  </button>
                </div>

                <div className="text-center">
                  <p className="text-muted small">
                    Don't have an account? <Link to="/doctor/signup" className="text-primary fw-bold text-decoration-none">Register as Doctor</Link>
                  </p>
                </div>
              </form>

              <div className="mt-4 text-center">
                <Link to="/" className="text-muted text-decoration-none small">
                  <i className="bi bi-arrow-left me-1"></i> {t.doctor_login?.back_home || 'Back to Home'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorLogin;
