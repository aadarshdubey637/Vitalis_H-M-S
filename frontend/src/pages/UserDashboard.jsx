import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';

const UserDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  const [stats, setStats] = useState({ total: 0, upcoming: 0, past: 0, cancelled: 0 });
  const [nextAppointment, setNextAppointment] = useState(null);
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get('/dashboard', {
        withCredentials: true,
        headers: { 'Accept': 'application/json' }
      });
      setStats(response.data.stats);
      setNextAppointment(response.data.next_appointment);
      setRecentAppointments(response.data.recent_appointments);
      setUserName(response.data.user_name);
    } catch (err) {
      if (err.response && err.response.status === 401) {
        navigate('/login');
      } else {
        setError('Failed to fetch dashboard data');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) return <div className="text-center py-5"><div className="spinner-border text-primary" role="status"></div></div>;
  if (error) return <div className="container py-5 text-center text-danger"><h3>{error}</h3><Link to="/" className="btn btn-primary mt-3">Go Home</Link></div>;

  return (
    <div className="container py-5">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">
            {t.dashboard?.welcome_back ? t.dashboard.welcome_back.replace('{name}', userName) : `Welcome back, ${userName}`}
          </h2>
          <p className="text-intro mb-0">{t.dashboard?.overview_subtitle || 'Here is a quick overview of your appointments and tools.'}</p>
        </div>
        <div className="mt-3 mt-md-0 d-flex gap-2">
          <Link to="/book" className="btn btn-primary btn-sm">
            <i className="bi bi-calendar-plus me-1"></i> {t.dashboard?.new_appointment || 'New Appointment'}
          </Link>
          <Link to="/chatbot" className="btn btn-outline-primary btn-sm">
            <i className="bi bi-robot me-1"></i> {t.dashboard?.ask_ai || 'Ask AI Assistant'}
          </Link>
        </div>
      </div>

      {/* Stats cards */}
      <div className="row g-3 mb-4">
        <div className="col-md-3">
          <div className="card h-100 shadow-sm dashboard-stat bg-auth-card border-secondary border-opacity-25">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-intro small text-muted">{t.dashboard?.total_appointments || 'Total Appointments'}</span>
                <i className="bi bi-journal-medical text-sky"></i>
              </div>
              <h3 className="mb-0 text-white">{stats.total}</h3>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card h-100 shadow-sm dashboard-stat bg-auth-card border-secondary border-opacity-25">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-intro small text-muted">{t.dashboard?.upcoming || 'Upcoming'}</span>
                <i className="bi bi-calendar-event text-success"></i>
              </div>
              <h3 className="mb-0 text-white">{stats.upcoming}</h3>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card h-100 shadow-sm dashboard-stat bg-auth-card border-secondary border-opacity-25">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-intro small text-muted">{t.dashboard?.past || 'Past'}</span>
                <i className="bi bi-clock-history text-muted"></i>
              </div>
              <h3 className="mb-0 text-white">{stats.past}</h3>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card h-100 shadow-sm dashboard-stat bg-auth-card border-secondary border-opacity-25">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-intro small text-muted">{t.dashboard?.cancelled || 'Cancelled'}</span>
                <i className="bi bi-x-octagon text-danger"></i>
              </div>
              <h3 className="mb-0 text-white">{stats.cancelled}</h3>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        {/* Next appointment */}
        <div className="col-lg-5">
          <div className="card h-100 shadow-sm dashboard-panel bg-auth-card border-secondary border-opacity-25">
            <div className="card-body">
              <h5 className="card-title mb-3 text-white">{t.dashboard?.next_appointment || 'Next appointment'}</h5>
              {nextAppointment ? (
                <div className="text-muted">
                  <p className="mb-1"><strong className="text-white">{t.booking?.date || 'Date'}:</strong> {nextAppointment.date}</p>
                  <p className="mb-1"><strong className="text-white">{t.booking?.doctor || 'Doctor'}:</strong> {nextAppointment.doctor_name} ({nextAppointment.specialization})</p>
                  <p className="mb-1"><strong className="text-white">{t.booking?.status || 'Status'}:</strong> {nextAppointment.status}</p>
                  <p className="mb-0"><strong className="text-white">{t.booking?.message || 'Message'}:</strong> {nextAppointment.message || t.booking?.no_info || 'No additional information.'}</p>
                </div>
              ) : (
                <>
                  <p className="text-intro mb-2 text-muted">{t.dashboard?.no_upcoming || 'You have no upcoming appointments.'}</p>
                  <Link to="/book" className="btn btn-primary btn-sm">
                    {t.dashboard?.book_first || 'Book your first appointment'}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Recent appointments */}
        <div className="col-lg-7">
          <div className="card h-100 shadow-sm dashboard-panel bg-auth-card border-secondary border-opacity-25">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="card-title mb-0 text-white">{t.dashboard?.recent_appointments || 'Recent appointments'}</h5>
                <Link to="/bookings" className="small text-sky text-decoration-none">
                  {t.dashboard?.view_all || 'View all'}
                </Link>
              </div>
              {recentAppointments.length > 0 ? (
                <div className="table-responsive">
                  <table className="table table-dark table-sm align-middle mb-0">
                    <thead>
                      <tr>
                        <th>{t.booking?.date || 'Date'}</th>
                        <th>{t.booking?.doctor || 'Doctor'}</th>
                        <th>{t.booking?.status || 'Status'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentAppointments.map(appt => (
                        <tr key={appt.id}>
                          <td>{appt.date}</td>
                          <td>{appt.doctor_name}</td>
                          <td>
                            {appt.status === 'Cancelled' ? (
                              <span className="badge bg-secondary">{t.appointments?.cancelled_status || 'Cancelled'}</span>
                            ) : (
                              <span className="badge bg-success">{t.appointments?.confirmed || 'Booked'}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-intro mb-0 text-muted">{t.dashboard?.no_appointments_yet || 'No appointments yet.'}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
