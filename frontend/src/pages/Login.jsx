import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';

const Login = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  const [loginType, setLoginType] = useState('patient'); // 'patient' or 'hospital'
  const [method, setMethod] = useState('password'); // 'password' or 'otp'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [statusLicense, setStatusLicense] = useState('');

  useEffect(() => {
    // Check if already authenticated
    const checkStatus = async () => {
      try {
        const response = await axios.get('/api/user_status', { withCredentials: true });
        if (response.data.is_authenticated) {
          if (response.data.role === 'doctor') {
            navigate('/doctor/dashboard');
          } else {
            navigate('/');
          }
        }
      } catch (err) {
        console.error('Error checking auth status:', err);
      }
    };
    checkStatus();
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const response = await axios.post('/login', {
        identifier,
        password,
        otp,
        login_method: method
      }, { withCredentials: true });

      if (response.data.success) {
        if (response.data.redirect) {
          // If the backend says where to redirect
          if (response.data.redirect.includes('doctor_dashboard')) {
            navigate('/doctor/dashboard');
          } else {
            navigate('/');
          }
        } else {
          navigate('/');
        }
      } else {
        setError(response.data.message || 'Login failed');
      }
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        if (method === 'otp' && !otp && err.response.status === 200) {
           // This might be the "OTP sent" response if handled as 200
           setMessage(err.response.data.message);
        } else {
           setError(err.response.data.message);
        }
      } else if (err.response && err.response.data && err.response.data.method === 'otp') {
        // OTP was sent successfully
        setMessage(err.response.data.message);
        setMethod('otp');
      } else {
        setError('An error occurred during login. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleMethod = () => {
    setMethod(method === 'password' ? 'otp' : 'password');
    setOtp('');
    setError('');
    setMessage('');
  };

  const checkHospitalStatus = () => {
    if (statusLicense.trim()) {
      navigate(`/hospital-status/${statusLicense}`);
    } else {
      alert(t.login?.enter_license_alert || 'Please enter a license number.');
    }
  };

  return (
    <div className="auth-page">
      <style>{`
        .auth-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          padding: 1rem 0 !important;
        }
        .auth-card {
          max-width: 450px;
          margin: 0 auto;
          background-color: var(--hms-bg-card, #0b1220) !important;
        }
        .vitalis-logo-container {
          text-align: center;
          margin-bottom: 1.5rem;
        }
        .vitalis-shield-wrapper {
          position: relative;
          display: inline-block;
          width: 65px;
          height: 72px;
          margin-bottom: 2px;
        }
        .vitalis-shield {
          width: 100%;
          height: 100%;
          background: radial-gradient(circle at 50% 40%, #26d0ce 0%, #1a9a98 70%, #137e7c 100%);
          clip-path: path('M 0,10 C 0,5 10,0 32.5,0 C 55,0 65,5 65,10 L 65,38 C 65,55 32.5,72 32.5,72 C 32.5,72 0,55 0,38 Z');
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
        }
        .vitalis-shield::after {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0; bottom: 0;
          background: linear-gradient(180deg, rgba(255,255,255,0.2) 0%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.3) 100%);
          pointer-events: none;
        }
        .vitalis-shield i {
          font-size: 2.2rem;
          color: white;
          z-index: 2;
          -webkit-text-stroke: 1px white;
        }
        .vitalis-brand-text {
          font-family: 'Inter', 'Segoe UI', sans-serif;
          font-weight: 900;
          font-size: 1.5rem;
          color: white;
          letter-spacing: 1px;
          text-transform: uppercase;
          margin-top: -2px;
          display: block;
        }
        .form-control {
          background-color: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(26, 188, 156, 0.2);
          color: white !important;
          border-radius: 8px;
          padding: 0.6rem 1rem;
          transition: all 0.3s ease;
        }
        .form-control:focus {
          background-color: rgba(255, 255, 255, 0.1) !important;
          border-color: #1abc9c !important;
          box-shadow: 0 0 0 0.25rem rgba(26, 188, 156, 0.25) !important;
          color: white !important;
          outline: none !important;
        }
        .form-control::placeholder {
          color: rgba(255, 255, 255, 0.4);
        }
        .bg-auth-card {
          background-color: var(--hms-bg-card, #0b1220) !important;
        }
        .x-small {
          font-size: 0.75rem;
        }
      `}</style>

      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-4">
            <div className="card auth-card shadow-lg border-secondary">
              <div className="card-body p-4">
                <div className="vitalis-logo-container">
                  <div className="vitalis-shield-wrapper">
                    <div className="vitalis-shield">
                      <i className="bi bi-plus-lg"></i>
                    </div>
                  </div>
                  <h1 className="vitalis-brand-text">Vitalis</h1>
                  <p className="text-muted small mt-2">
                    {loginType === 'patient' 
                      ? (t.login?.patient_prompt || 'Access your patient dashboard')
                      : (t.login?.hospital_prompt || 'Hospitals can register or track status above')}
                  </p>
                </div>

                {/* Login Type Selector */}
                <div className="d-flex gap-2 mb-4 p-1 bg-dark rounded-pill border border-secondary">
                  <button 
                    type="button" 
                    className={`btn rounded-pill flex-fill py-2 fw-bold small ${loginType === 'patient' ? 'btn-primary' : 'btn-link text-muted text-decoration-none'}`}
                    onClick={() => setLoginType('patient')}
                  >
                    {t.login?.patient || 'Patient'}
                  </button>
                  <button 
                    type="button" 
                    className={`btn rounded-pill flex-fill py-2 fw-bold small ${loginType === 'hospital' ? 'btn-primary' : 'btn-link text-muted text-decoration-none'}`}
                    onClick={() => setLoginType('hospital')}
                  >
                    {t.login?.hospital || 'Hospital'}
                  </button>
                </div>

                {/* Hospital Registration Link */}
                {loginType === 'hospital' && (
                  <div className="text-center mb-4 animate__animated animate__fadeIn">
                    <div className="p-3 bg-primary-soft-v2 rounded-4 border border-primary border-opacity-25" style={{ backgroundColor: 'rgba(26, 188, 156, 0.1)' }}>
                      <p className="text-muted small mb-2">{t.register?.want_to_register_hospital || 'Want to register your hospital?'}</p>
                      <Link to="/register-hospital" className="btn btn-sm btn-primary rounded-pill px-4">{t.login?.register_now || 'Register Now'}</Link>
                      <p className="mt-2 mb-0">
                        <a href="#" data-bs-toggle="modal" data-bs-target="#checkStatusModal" className="x-small text-primary text-decoration-none">
                          {t.login?.track_application || 'Check Status'}
                        </a>
                      </p>
                    </div>
                  </div>
                )}

                <form onSubmit={handleLogin} style={{ opacity: loginType === 'hospital' ? 0.3 : 1, pointerEvents: loginType === 'hospital' ? 'none' : 'auto' }}>
                  {error && <div className="alert alert-danger small py-2">{error}</div>}
                  {message && <div className="alert alert-info small py-2">{message}</div>}
                  
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-muted">{t.login?.email_or_mobile || 'Email or Mobile'}</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={t.login?.email_or_mobile || 'Enter email or mobile'} 
                      required 
                    />
                  </div>
                  
                  {method === 'password' ? (
                    <div className="mb-3">
                      <label className="form-label small fw-bold text-muted">{t.login?.password || 'Password'}</label>
                      <div className="position-relative">
                        <input 
                          type={showPassword ? "text" : "password"} 
                          className="form-control pe-5" 
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••" 
                          required={method === 'password'}
                        />
                        <button 
                          type="button" 
                          className="btn position-absolute top-50 end-0 translate-middle-y border-0 text-muted px-3"
                          onClick={() => setShowPassword(!showPassword)}
                          style={{ background: 'transparent' }}
                        >
                          <i className={`bi ${showPassword ? 'bi-eye' : 'bi-eye-slash'} fs-5`}></i>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mb-3">
                      <label className="form-label small fw-bold text-muted">{t.login?.otp_placeholder || 'Enter OTP'}</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        placeholder={t.login?.otp_placeholder || '6-digit code'} 
                        required={method === 'otp'}
                      />
                    </div>
                  )}

                  <div className="mb-3 d-flex justify-content-between align-items-center">
                    <div className="form-check">
                      <input type="checkbox" className="form-check-input" id="remember" />
                      <label className="form-check-label small text-muted" htmlFor="remember">{t.login?.remember_me || 'Remember me'}</label>
                    </div>
                    <button type="button" onClick={toggleMethod} className="btn btn-link btn-sm text-primary p-0 text-decoration-none small">
                      {method === 'otp' 
                        ? (t.login?.login_with_password || 'Login via Password?') 
                        : (t.login?.login_with_otp || 'Login via OTP?')}
                    </button>
                  </div>

                  <div className="d-grid mb-4">
                    <button type="submit" className="btn btn-primary shadow-sm" id="submitBtn" disabled={loading}>
                      {loading ? (
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                      ) : null}
                      {method === 'otp' ? (t.login?.verify_otp || 'Verify OTP') : (t.login?.login_button || 'Login')}
                    </button>
                  </div>

                  <div id="googleLoginSection">
                    <div className="text-center my-3 position-relative">
                      <hr className="border-secondary opacity-20" />
                      <span className="position-absolute top-50 start-50 translate-middle bg-auth-card px-3 text-muted x-small fw-bold">
                        {t.login?.or_continue_with || 'OR'}
                      </span>
                    </div>

                    <div className="d-grid">
                      <a href="/login/google" className="btn btn-outline-secondary border-secondary text-white d-flex align-items-center justify-content-center gap-2 py-1.5 rounded-3 hover-bg-dark transition-all">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 48 48">
                          <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"></path>
                          <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"></path>
                          <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"></path>
                          <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"></path>
                        </svg>
                        Google
                      </a>
                    </div>
                  </div>

                  <p className="text-center mt-4 mb-0 small text-muted">
                    {t.signup?.dont_have_account || "Don't have an account?"} <Link to="/signup" className="text-primary fw-bold text-decoration-none">{t.signup?.register_now || 'Register Now'}</Link>
                  </p>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Check Status Modal */}
      <div className="modal fade" id="checkStatusModal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content bg-auth-card border-secondary text-white">
            <div className="modal-header border-secondary">
              <h5 className="modal-title">{t.login?.track_application || 'Check Registration Status'}</h5>
              <button type="button" className="btn-close btn-close-white" data-bs-dismiss="modal"></button>
            </div>
            <div className="modal-body p-4">
              <p className="text-muted small mb-4">{t.login?.license_number || 'Enter your License Number to track your approval status.'}</p>
              <div className="input-group">
                <input 
                  type="text" 
                  className="form-control" 
                  value={statusLicense}
                  onChange={(e) => setStatusLicense(e.target.value)}
                  placeholder={t.login?.license_number || 'Enter License Number'} 
                />
                <button 
                  className="btn btn-primary" 
                  type="button" 
                  onClick={checkHospitalStatus}
                  data-bs-dismiss="modal"
                >
                  {t.login?.track || 'Track'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
