import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [userStatus, setUserStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statusRes, dashboardRes] = await Promise.all([
          axios.get('/api/user_status'),
          axios.get('/api/dashboard')
        ]);
        setUserStatus(statusRes.data);
        setData(dashboardRes.data);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        // If not logged in, we might want to redirect or show a message
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="container py-5 text-center text-white">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (!userStatus?.is_authenticated) {
    return (
      <div className="container py-5 text-center text-white">
        <h2>{t.common?.please_login || 'Please log in to view your dashboard.'}</h2>
        <Link to="/login" className="btn btn-primary mt-3">
          {t.nav?.login || 'Login'}
        </Link>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4">
        <div>
          <h2 className="fw-bold mb-1 text-white">
            {t.dashboard?.welcome_back?.replace('{name}', userStatus.name) || `Welcome back, ${userStatus.name}`}
          </h2>
          <p className="text-muted mb-0">
            {t.dashboard?.overview_subtitle || 'Here is a quick overview of your appointments and tools.'}
          </p>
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
          <div className="card h-100 shadow-sm bg-dark border-secondary">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted small">{t.dashboard?.total_appointments || 'Total Appointments'}</span>
                <i className="bi bi-journal-medical text-primary"></i>
              </div>
              <h3 className="mb-0 text-white">{data?.stats?.total || 0}</h3>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card h-100 shadow-sm bg-dark border-secondary">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted small">{t.dashboard?.upcoming || 'Upcoming'}</span>
                <i className="bi bi-calendar-event text-success"></i>
              </div>
              <h3 className="mb-0 text-white">{data?.stats?.upcoming || 0}</h3>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card h-100 shadow-sm bg-dark border-secondary">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted small">{t.dashboard?.past || 'Past'}</span>
                <i className="bi bi-clock-history text-muted"></i>
              </div>
              <h3 className="mb-0 text-white">{data?.stats?.past || 0}</h3>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card h-100 shadow-sm bg-dark border-secondary">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-muted small">{t.dashboard?.cancelled || 'Cancelled'}</span>
                <i className="bi bi-x-octagon text-danger"></i>
              </div>
              <h3 className="mb-0 text-white">{data?.stats?.cancelled || 0}</h3>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        {/* Next appointment */}
        <div className="col-lg-5">
          <div className="card h-100 shadow-sm bg-dark border-secondary">
            <div className="card-body text-white">
              <h5 className="card-title mb-3">{t.dashboard?.next_appointment || 'Next appointment'}</h5>
              {data?.next_appointment ? (
                <>
                  <p className="mb-1 text-muted"><strong>{t.booking?.date || 'Date'}:</strong> {data.next_appointment.date}</p>
                  <p className="mb-1 text-muted"><strong>{t.booking?.doctor || 'Doctor'}:</strong> {data.next_appointment.doctor_name} ({data.next_appointment.specialization})</p>
                  <p className="mb-1 text-muted"><strong>{t.booking?.status || 'Status'}:</strong> <span className="badge bg-success">{data.next_appointment.status}</span></p>
                  <p className="mb-0 text-muted"><strong>{t.booking?.message || 'Message'}:</strong> {data.next_appointment.message || (t.booking?.no_info || 'No additional information.')}</p>
                </>
              ) : (
                <>
                  <p className="text-muted mb-2">{t.dashboard?.no_upcoming || 'You have no upcoming appointments.'}</p>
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
          <div className="card h-100 shadow-sm bg-dark border-secondary">
            <div className="card-body text-white">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="card-title mb-0">{t.dashboard?.recent_appointments || 'Recent appointments'}</h5>
                <Link to="/bookings" className="small text-primary text-decoration-none">
                  {t.dashboard?.view_all || 'View all'}
                </Link>
              </div>
              {data?.recent_appointments?.length > 0 ? (
                <div className="table-responsive">
                  <table className="table table-sm table-dark table-hover align-middle mb-0">
                    <thead>
                      <tr>
                        <th className="border-secondary">{t.booking?.date || 'Date'}</th>
                        <th className="border-secondary">{t.booking?.doctor || 'Doctor'}</th>
                        <th className="border-secondary">{t.booking?.status || 'Status'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recent_appointments.map((appt) => (
                        <tr key={appt.id}>
                          <td className="border-secondary text-muted">{appt.date}</td>
                          <td className="border-secondary text-muted">{appt.doctor_name}</td>
                          <td className="border-secondary">
                            <span className={`badge ${appt.status === 'Cancelled' ? 'bg-secondary' : 'bg-success'}`}>
                              {appt.status === 'Cancelled' ? (t.appointments?.cancelled_status || 'Cancelled') : (t.appointments?.confirmed || 'Booked')}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-muted mb-0">{t.dashboard?.no_appointments_yet || 'No appointments yet.'}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
