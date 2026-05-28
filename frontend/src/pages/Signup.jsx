import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';

const Signup = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    mobile: '',
    password: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const response = await axios.post('/signup', formData, {
        withCredentials: true,
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (response.data.success) {
        setMessage(response.data.message);
        setTimeout(() => {
          navigate('/login');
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
    <div className="auth-page">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-4">
            <div className="card auth-card">
              <div className="card-body p-4 p-sm-5">
                <div className="text-center mb-4">
                  <i className="bi bi-person-plus fs-1 text-sky"></i>
                  <h3 className="fw-bold mt-2">{t.signup?.create_account || 'Create Account'}</h3>
                  <p className="text-hero-muted small">{t.signup?.join_network || 'Join our hospital network'}</p>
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
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-hero-muted">{t.signup?.full_name || 'Full Name'}</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      name="name" 
                      placeholder="John Doe" 
                      required 
                      value={formData.name}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-hero-muted">{t.signup?.email_address || 'Email Address'}</label>
                    <input 
                      type="email" 
                      className="form-control" 
                      name="email" 
                      placeholder="john@example.com" 
                      required 
                      value={formData.email}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-hero-muted">{t.signup?.mobile_number || 'Mobile Number'}</label>
                    <input 
                      type="tel" 
                      className="form-control" 
                      name="mobile" 
                      placeholder="+91 9876543210" 
                      required 
                      value={formData.mobile}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="mb-4">
                    <label className="form-label small fw-bold text-hero-muted">{t.signup?.password || 'Password'}</label>
                    <input 
                      type="password" 
                      className="form-control" 
                      name="password" 
                      placeholder={t.signup?.password_hint || 'Min. 6 characters'} 
                      minLength="6" 
                      required 
                      value={formData.password}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="d-grid mb-4">
                    <button 
                      type="submit" 
                      className="btn btn-primary shadow-sm"
                      disabled={loading}
                    >
                      {loading ? (
                        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                      ) : (
                        t.signup?.sign_up_button || 'Sign Up'
                      )}
                    </button>
                  </div>
                </form>

                <p className="text-center small mb-0 text-hero-muted">
                  {t.signup?.already_have_account || 'Already have an account?'}
                  <Link to="/login" className="text-sky fw-bold text-decoration-none ms-1">
                    {t.signup?.login_here || 'Login here'}
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signup;
