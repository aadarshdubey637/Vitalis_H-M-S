import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from '../context/LanguageContext';

const Footer = () => {
  const { t } = useTranslation();

  return (
    <footer className="py-5" style={{ backgroundColor: '#020617', borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
      <div className="container">
        <div className="row gy-4">
          <div className="col-lg-4 col-md-6">
            <Link className="navbar-brand fw-bold fs-3 text-white d-block mb-3" to="/">
              <div className="d-inline-flex align-items-center justify-content-center me-2" style={{ width: '40px', height: '44px', background: 'linear-gradient(135deg, #26d0ce 0%, #1a9a98 100%)', clipPath: "path('M 0,5 C 0,2 5,0 20,0 C 35,0 40,2 40,5 L 40,25 C 40,35 20,44 20,44 C 20,44 0,35 0,25 Z')", verticalAlign: 'middle' }}>
                <i className="bi bi-plus-lg" style={{ color: 'white', fontSize: '1.3rem', fontWeight: '900' }}></i>
              </div>Vitalis
            </Link>
            <p className="text-muted small pe-lg-5">
              {t.footer?.about_text || 'Empowering healthcare through technology. We provide a seamless connection between patients and top-tier medical facilities for a healthier tomorrow.'}
            </p>
            <div className="d-flex gap-3 mt-4">
              <a href="#" className="btn btn-outline-secondary btn-sm rounded-circle p-2" style={{ width: '35px', height: '35px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className="bi bi-facebook"></i>
              </a>
              <a href="#" className="btn btn-outline-secondary btn-sm rounded-circle p-2" style={{ width: '35px', height: '35px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className="bi bi-twitter-x"></i>
              </a>
              <a href="#" className="btn btn-outline-secondary btn-sm rounded-circle p-2" style={{ width: '35px', height: '35px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className="bi bi-instagram"></i>
              </a>
              <a href="#" className="btn btn-outline-secondary btn-sm rounded-circle p-2" style={{ width: '35px', height: '35px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className="bi bi-linkedin"></i>
              </a>
            </div>
          </div>

          <div className="col-lg-2 col-md-6">
            <h6 className="text-white fw-bold mb-4">{t.footer?.quick_links || 'Quick Links'}</h6>
            <ul className="list-unstyled">
              <li className="mb-2"><Link to="/" className="text-muted text-decoration-none small hover-link">{t.nav?.home || 'Home'}</Link></li>
              <li className="mb-2"><Link to="/hospitals" className="text-muted text-decoration-none small hover-link">{t.nav?.hospitals || 'Hospitals'}</Link></li>
              <li className="mb-2"><Link to="/doctors" className="text-muted text-decoration-none small hover-link">{t.nav?.doctors || 'Doctors'}</Link></li>
              <li className="mb-2"><Link to="/book" className="text-muted text-decoration-none small hover-link">{t.nav?.book_now || 'Book Now'}</Link></li>
            </ul>
          </div>

          <div className="col-lg-2 col-md-6">
            <h6 className="text-white fw-bold mb-4">{t.footer?.services || 'AI Services'}</h6>
            <ul className="list-unstyled">
              <li className="mb-2"><Link to="/symptom-checker" className="text-muted text-decoration-none small hover-link">{t.nav?.symptom_checker || 'Symptom Checker'}</Link></li>
              <li className="mb-2"><Link to="/chatbot" className="text-muted text-decoration-none small hover-link">{t.nav?.health_chatbot || 'Health Chatbot'}</Link></li>
              <li className="mb-2"><a href="#" className="text-muted text-decoration-none small hover-link">{t.nav?.emergency_help || 'Emergency Help'}</a></li>
              <li className="mb-2"><a href="#" className="text-muted text-decoration-none small hover-link">{t.nav?.virtual_consultation || 'Virtual Consultation'}</a></li>
            </ul>
          </div>

          <div className="col-lg-4 col-md-6">
            <h6 className="text-white fw-bold mb-4">{t.footer?.contact || 'Get In Touch'}</h6>
            <ul className="list-unstyled">
              <li className="mb-3 d-flex gap-3">
                <i className="bi bi-geo-alt text-primary"></i>
                <span className="text-muted small">{t.footer?.address || '123 Health Street, Medical Hub, Bhopal, MP 462001'}</span>
              </li>
              <li className="mb-3 d-flex gap-3">
                <i className="bi bi-telephone text-primary"></i>
                <span className="text-muted small">{t.footer?.phone || '+91 98765 43210'}</span>
              </li>
              <li className="mb-3 d-flex gap-3">
                <i className="bi bi-envelope text-primary"></i>
                <span className="text-muted small">{t.footer?.email || 'support@citycare.com'}</span>
              </li>
            </ul>
          </div>
        </div>

        <hr className="my-5 border-secondary opacity-10" />

        <div className="row align-items-center">
          <div className="col-md-6 text-center text-md-start">
            <p className="text-muted small mb-0">&copy; {t.footer?.copyright || '2026 Vitalis Healthcare. All rights reserved.'}</p>
          </div>
          <div className="col-md-6 text-center text-md-end mt-3 mt-md-0">
            <a href="#" className="text-muted text-decoration-none small hover-link me-4">{t.footer?.privacy_policy || 'Privacy Policy'}</a>
            <a href="#" className="text-muted text-decoration-none small hover-link">{t.footer?.terms_of_service || 'Terms of Service'}</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
