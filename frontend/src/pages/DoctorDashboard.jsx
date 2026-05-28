import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';

const DoctorDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, completed: 0, cancelled: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get('/doctor/dashboard', {
        withCredentials: true,
        headers: { 'Accept': 'application/json' }
      });
      setDoctor(response.data.doctor);
      setAppointments(response.data.appointments);
      setStats(response.data.stats);
    } catch (err) {
      if (err.response && err.response.status === 401) {
        navigate('/doctor/login');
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

  const handleAction = async (apptId, action) => {
    if (action === 'cancel' && !window.confirm(t.doctor_dashboard?.cancel_confirm || 'Cancel this appointment?')) {
      return;
    }

    try {
      await axios.post(`/doctor/appointment-action/${apptId}/${action}`, {}, { withCredentials: true });
      fetchDashboardData();
    } catch (err) {
      alert('Failed to perform action');
    }
  };

  const handleLogout = async () => {
    try {
      await axios.get('/doctor/logout', { withCredentials: true });
      navigate('/doctor/login');
    } catch (err) {
      console.error('Logout failed:', err);
    }
  };

  if (loading) return <div className="text-center py-5"><div className="spinner-border text-primary" role="status"></div></div>;
  if (error) return <div className="container py-5 text-center text-danger"><h3>{error}</h3><Link to="/" className="btn btn-primary mt-3">Go Home</Link></div>;
  if (!doctor) return null;

  return (
    <div className="container py-4">
      {/* Header Section */}
      <div className="row mb-4">
        <div className="col-12">
          <div className="card bg-auth-card border-secondary shadow-sm rounded-4 p-4">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
              <div className="d-flex align-items-center">
                <div className="avatar-md me-3 rounded-circle bg-primary bg-opacity-10 d-flex align-items-center justify-content-center text-primary fw-bold overflow-hidden" style={{ width: '60px', height: '60px' }}>
                  {doctor.image_filename ? (
                    <img src={`/static/image/${doctor.image_filename}`} className="w-100 h-100 object-fit-cover" alt={doctor.name} />
                  ) : (
                    <span className="fs-3">{doctor.name[0]}</span>
                  )}
                </div>
                <div>
                  <h3 className="fw-bold text-white mb-1">{t.common?.dr_prefix || 'Dr.'} {doctor.name}</h3>
                  <p className="text-muted mb-0"><i className="bi bi-hospital me-1"></i> {doctor.hospital_name} | <span className="text-primary small fw-bold">{doctor.specialization}</span></p>
                </div>
              </div>
              <div>
                <button onClick={handleLogout} className="btn btn-outline-danger rounded-pill px-4">
                  <i className="bi bi-box-arrow-right me-1"></i> {t.doctor_dashboard?.logout || 'Logout'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="row g-4 mb-4">
        <div className="col-md-3">
          <div className="card bg-auth-card border-secondary shadow-sm rounded-4 p-4 h-100 text-center">
            <div className="text-primary mb-2 display-6"><i className="bi bi-journal-medical"></i></div>
            <h2 className="fw-bold text-white mb-0">{stats.total}</h2>
            <p className="text-muted small mb-0">{t.doctor_dashboard?.total_appointments || 'Total Appointments'}</p>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card bg-auth-card border-secondary shadow-sm rounded-4 p-4 h-100 text-center">
            <div className="text-warning mb-2 display-6"><i className="bi bi-clock-history"></i></div>
            <h2 className="fw-bold text-white mb-0">{stats.pending}</h2>
            <p className="text-muted small mb-0">{t.doctor_dashboard?.pending || 'Pending'}</p>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card bg-auth-card border-secondary shadow-sm rounded-4 p-4 h-100 text-center">
            <div className="text-success mb-2 display-6"><i className="bi bi-check-circle-fill"></i></div>
            <h2 className="fw-bold text-white mb-0">{stats.completed}</h2>
            <p className="text-muted small mb-0">{t.doctor_dashboard?.completed || 'Completed'}</p>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card bg-auth-card border-secondary shadow-sm rounded-4 p-4 h-100 text-center">
            <div className="text-danger mb-2 display-6"><i className="bi bi-x-octagon-fill"></i></div>
            <h2 className="fw-bold text-white mb-0">{stats.cancelled}</h2>
            <p className="text-muted small mb-0">{t.doctor_dashboard?.cancelled || 'Cancelled'}</p>
          </div>
        </div>
      </div>

      {/* Appointments Table */}
      <div className="row">
        <div className="col-12">
          <div className="card bg-auth-card border-secondary shadow-lg rounded-4 overflow-hidden">
            <div className="card-header bg-dark border-secondary p-4">
              <h5 className="fw-bold text-white mb-0"><i className="bi bi-calendar-event me-2 text-primary"></i> {t.doctor_dashboard?.patient_appointments || 'Patient Appointments'}</h5>
            </div>
            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="table table-dark table-hover mb-0 align-middle">
                  <thead className="bg-secondary bg-opacity-10">
                    <tr>
                      <th className="ps-4 py-3">{t.doctor_dashboard?.patient_details || 'Patient Details'}</th>
                      <th className="py-3">{t.doctor_dashboard?.date_time || 'Date & Time'}</th>
                      <th className="py-3">{t.doctor_dashboard?.status || 'Status'}</th>
                      <th className="pe-4 py-3 text-end">{t.doctor_dashboard?.actions || 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.length > 0 ? (
                      appointments.map(appt => (
                        <tr key={appt.id}>
                          <td className="ps-4 py-3">
                            <span className="text-white fw-bold d-block">{appt.patient_name}</span>
                            <span className="text-muted x-small">{appt.phone} | {appt.email}</span>
                          </td>
                          <td className="py-3">
                            <span className="text-white d-block small">{appt.date}</span>
                            <span className="text-primary x-small fw-bold">{appt.time_slot}</span>
                          </td>
                          <td className="py-3">
                            {appt.status === 'Booked' ? (
                              <span className="badge bg-warning-soft text-warning rounded-pill px-3 py-1 x-small">{(t.doctor_dashboard?.pending || 'PENDING').toUpperCase()}</span>
                            ) : appt.status === 'Completed' ? (
                              <span className="badge bg-success-soft text-success rounded-pill px-3 py-1 x-small">{(t.doctor_dashboard?.completed || 'COMPLETED').toUpperCase()}</span>
                            ) : (
                              <span className="badge bg-danger-soft text-danger rounded-pill px-3 py-1 x-small">{(t.doctor_dashboard?.cancelled || 'CANCELLED').toUpperCase()}</span>
                            )}
                          </td>
                          <td className="pe-4 py-3 text-end">
                            {appt.status === 'Booked' ? (
                              <div className="btn-group">
                                <button onClick={() => handleAction(appt.id, 'complete')} className="btn btn-sm btn-success rounded-pill me-2 px-3">
                                  <i className="bi bi-check-lg"></i> {t.doctor_dashboard?.complete_btn || 'Complete'}
                                </button>
                                <button onClick={() => handleAction(appt.id, 'cancel')} className="btn btn-sm btn-outline-danger rounded-pill px-3">
                                  <i className="bi bi-x-lg"></i>
                                </button>
                              </div>
                            ) : (
                              <span className="text-muted small italic">{t.doctor_dashboard?.no_actions || 'No actions'}</span>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className="text-center py-5 text-muted">
                          <i className="bi bi-calendar-x fs-1 mb-3 d-block opacity-25"></i>
                          {t.doctor_dashboard?.no_appointments || 'No appointments found in your schedule.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        .bg-warning-soft { background: rgba(245, 158, 11, 0.1); }
        .bg-success-soft { background: rgba(74, 222, 128, 0.1); }
        .bg-danger-soft { background: rgba(239, 68, 68, 0.1); }
      `}</style>
    </div>
  );
};

export default DoctorDashboard;
