import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from '../context/LanguageContext';
import axios from 'axios';

const Navbar = () => {
  const { t, currentLang, changeLanguage } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [userStatus, setUserStatus] = useState({ is_authenticated: false, role: null, name: null });
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchUserStatus = async () => {
    try {
      const response = await axios.get('/api/user_status', { withCredentials: true });
      setUserStatus(response.data);
    } catch (error) {
      console.error('Error fetching user status:', error);
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await axios.get('/api/notifications/unread', { withCredentials: true });
      setNotifications(response.data);
      setUnreadCount(response.data.length);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  useEffect(() => {
    fetchUserStatus();
  }, [location.pathname]);

  useEffect(() => {
    if (userStatus.is_authenticated) {
      fetchNotifications();
      // Set up polling for notifications every 30 seconds
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [userStatus.is_authenticated]);

  const handleClearNotifications = async () => {
    try {
      await axios.post('/api/notifications/clear-all', {}, { withCredentials: true });
      setNotifications([]);
      setUnreadCount(0);
    } catch (error) {
      console.error('Error clearing notifications:', error);
    }
  };

  const isActive = (path) => location.pathname === path;

  const handleLogout = async (e) => {
    e.preventDefault();
    try {
      await axios.get('/logout', { withCredentials: true });
      setUserStatus({ is_authenticated: false, role: null, name: null });
      setNotifications([]);
      setUnreadCount(0);
      navigate('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow-sm">
      <div className="container">
        <Link className="navbar-brand fw-bold" to="/" style={{ letterSpacing: '1px', textTransform: 'uppercase', fontWeight: '800' }}>
          Vitalis
        </Link>
        <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNavbar"
                aria-controls="mainNavbar" aria-expanded="false" aria-label="Toggle navigation">
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="mainNavbar">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            <li className="nav-item">
              <Link className={`nav-link ${isActive('/') ? 'active' : ''}`} to="/">
                {t.nav?.home || 'Home'}
              </Link>
            </li>

            <li className="nav-item dropdown">
              <a className={`nav-link dropdown-toggle ${['/symptom-checker', '/chatbot', '/doctors'].includes(location.pathname) ? 'active' : ''}`} 
                 href="#" id="servicesDropdown" role="button" data-bs-toggle="dropdown" aria-expanded="false">
                {t.nav?.ai_services || 'AI Services'}
              </a>
              <ul className="dropdown-menu shadow border-0 animate slideIn" aria-labelledby="servicesDropdown">
                <li><Link className="dropdown-item" to="/hospitals"><i className="bi bi-building me-2 text-primary"></i>{t.hospitals?.title || 'Discover Hospitals'}</Link></li>
                <li><Link className="dropdown-item" to="/symptom-checker"><i className="bi bi-robot me-2 text-primary"></i>{t.nav?.symptom_checker || 'Symptom Checker'}</Link></li>
                <li><Link className="dropdown-item" to="/chatbot"><i className="bi bi-chat-dots me-2 text-primary"></i>{t.nav?.health_chatbot || 'Health AI Chatbot'}</Link></li>
                <li><hr className="dropdown-divider" /></li>
                <li><Link className="dropdown-item" to="/doctors"><i className="bi bi-people me-2 text-primary"></i>{t.nav?.doctors || 'Our Doctors'}</Link></li>
              </ul>
            </li>

            <li className="nav-item dropdown">
              <a className={`nav-link dropdown-toggle ${['/book', '/bookings'].includes(location.pathname) ? 'active' : ''}`} 
                 href="#" id="appointmentsDropdown" role="button" data-bs-toggle="dropdown" aria-expanded="false">
                {t.booking?.title || 'Appointments'}
              </a>
              <ul className="dropdown-menu shadow border-0 animate slideIn" aria-labelledby="appointmentsDropdown">
                <li><Link className="dropdown-item" to="/book"><i className="bi bi-calendar-plus me-2 text-primary"></i>{t.booking?.book_button || 'Book Appointment'}</Link></li>
                <li><Link className="dropdown-item" to="/bookings"><i className="bi bi-list-check me-2 text-primary"></i>{t.booking?.my_bookings || 'My Bookings'}</Link></li>
              </ul>
            </li>

            <li className="nav-item">
              <Link className={`nav-link ${isActive('/register-hospital') ? 'active' : ''}`} to="/register-hospital">
                <i className="bi bi-building-add me-1"></i> {t.nav?.register_hospital || 'Register Hospital'}
              </Link>
            </li>

            {userStatus.is_authenticated && userStatus.role === 'admin' && (
              <li className="nav-item">
                <Link className={`nav-link ${isActive('/admin/dashboard') ? 'active' : ''}`} to="/admin/dashboard">
                  {t.common?.admin_panel || 'Admin Panel'}
                </Link>
              </li>
            )}
          </ul>

          <ul className="navbar-nav mb-2 mb-lg-0">
            {userStatus.is_authenticated && (
              <li className="nav-item dropdown me-2">
                <a className="nav-link position-relative" href="#" id="notifDropdown" role="button" data-bs-toggle="dropdown" aria-expanded="false" onClick={handleClearNotifications}>
                  <i className="bi bi-bell"></i>
                  {unreadCount > 0 && (
                    <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style={{ fontSize: '0.6rem' }}>
                      {unreadCount}
                    </span>
                  )}
                </a>
                <ul className="dropdown-menu dropdown-menu-end shadow border-0 animate slideIn p-0" aria-labelledby="notifDropdown" style={{ minWidth: '280px', maxHeight: '400px', overflowY: 'auto' }}>
                  <li className="p-2 border-bottom bg-auth-card text-white">
                    <div className="d-flex justify-content-between align-items-center">
                      <h6 className="mb-0 small fw-bold">Notifications</h6>
                    </div>
                  </li>
                  {notifications.length > 0 ? (
                    notifications.map(n => (
                      <li key={n.id} className="dropdown-item p-3 border-bottom whitespace-normal" style={{ whiteSpace: 'normal' }}>
                        <div className="small text-white mb-1">{n.message}</div>
                        <div className="x-small text-muted">{n.created_at}</div>
                      </li>
                    ))
                  ) : (
                    <li className="p-4 text-center text-muted small">
                      <i className="bi bi-bell-slash d-block mb-2 fs-4"></i>
                      No new notifications
                    </li>
                  )}
                </ul>
              </li>
            )}

            <li className="nav-item dropdown me-2">
              <a className="nav-link dropdown-toggle d-flex align-items-center" href="#" id="langDropdown" role="button" data-bs-toggle="dropdown" aria-expanded="false">
                <i className="bi bi-translate me-1"></i>
                {currentLang === 'hi' ? 'हिन्दी' : 'English'}
              </a>
              <ul className="dropdown-menu dropdown-menu-end shadow border-0 animate slideIn" aria-labelledby="langDropdown">
                <li><button className={`dropdown-item ${currentLang !== 'hi' ? 'active' : ''}`} onClick={() => changeLanguage('en')}><i className="bi bi-globe me-2"></i>English</button></li>
                <li><button className={`dropdown-item ${currentLang === 'hi' ? 'active' : ''}`} onClick={() => changeLanguage('hi')}><i className="bi bi-globe me-2"></i>हिन्दी</button></li>
              </ul>
            </li>

            {userStatus.is_authenticated ? (
              <li className="nav-item dropdown">
                <a className="nav-link dropdown-toggle d-flex align-items-center" href="#" id="userDropdown" role="button" data-bs-toggle="dropdown" aria-expanded="false">
                  <i className="bi bi-person-circle me-1"></i>
                  {userStatus.name}
                </a>
                <ul className="dropdown-menu dropdown-menu-end shadow border-0 animate slideIn" aria-labelledby="userDropdown">
                  {userStatus.role === 'admin' && (
                    <li><Link className="dropdown-item" to="/admin/dashboard"><i className="bi bi-shield-lock me-2"></i>Admin Dashboard</Link></li>
                  )}
                  {userStatus.role === 'doctor' && (
                    <li><Link className="dropdown-item" to="/doctor/dashboard"><i className="bi bi-speedometer2 me-2"></i>Doctor Dashboard</Link></li>
                  )}
                  {userStatus.role === 'patient' && (
                    <li><Link className="dropdown-item" to="/dashboard"><i className="bi bi-speedometer2 me-2"></i>{t.nav?.my_profile || 'Dashboard'}</Link></li>
                  )}
                  <li><hr className="dropdown-divider" /></li>
                  <li><button className="dropdown-item text-danger border-0 bg-transparent w-100 text-start" onClick={handleLogout}><i className="bi bi-box-arrow-right me-2"></i>{t.nav?.logout || 'Logout'}</button></li>
                </ul>
              </li>
            ) : (
              <div className="d-flex gap-2 ms-2">
                <Link to="/login" className="btn btn-outline-light rounded-pill px-4 btn-sm d-flex align-items-center">
                  <i className="bi bi-box-arrow-in-right me-1"></i> {t.nav?.login || 'Login'}
                </Link>
                <Link to="/signup" className="btn btn-light text-primary rounded-pill px-4 btn-sm d-flex align-items-center fw-bold">
                  {t.nav?.sign_up || 'Sign Up'}
                </Link>
              </div>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
