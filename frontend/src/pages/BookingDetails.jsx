import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';

const BookingDetails = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedAppt, setSelectedAppt] = useState(null);

  const fetchBookings = async () => {
    try {
      const response = await axios.get('/booking-details', {
        withCredentials: true,
        headers: { 'Accept': 'application/json' }
      });
      setAppointments(response.data.appointments);
    } catch (err) {
      if (err.response && err.response.status === 401) {
        navigate('/login');
      } else {
        setError('Failed to fetch bookings');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancel = async (apptId) => {
    if (window.confirm(t.booking_details?.confirm_cancel || 'Are you sure you want to cancel this appointment?')) {
      try {
        await axios.post(`/cancel-booking/${apptId}`, {}, { withCredentials: true });
        fetchBookings();
      } catch (err) {
        alert('Failed to cancel appointment');
      }
    }
  };

  if (loading) return <div className="text-center py-5"><div className="spinner-border text-primary" role="status"></div></div>;
  if (error) return <div className="container py-5 text-center text-danger"><h3>{error}</h3><Link to="/" className="btn btn-primary mt-3">Go Home</Link></div>;

  return (
    <div className="container py-5">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">{t.booking_details?.title || 'My Appointments'}</h2>
          <p className="text-muted mb-0">{t.booking_details?.manage_visits || 'View and manage your upcoming visits.'}</p>
        </div>
        <Link to="/book" className="btn btn-primary mt-3 mt-md-0">
          <i className="bi bi-plus-circle me-1"></i> {t.dashboard?.new_appointment || 'New Appointment'}
        </Link>
      </div>

      {appointments.length > 0 ? (
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead className="table-light">
              <tr>
                <th>#</th>
                <th>{t.booking?.date || 'Date'}</th>
                <th>{t.booking?.doctor || 'Doctor'}</th>
                <th>{t.booking?.patient_name || 'Patient'}</th>
                <th>{t.booking?.status || 'Status'}</th>
                <th>{t.booking_details?.actions || 'Actions'}</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appt, index) => (
                <tr key={appt.id}>
                  <td>{index + 1}</td>
                  <td>
                    {appt.date}
                    <br />
                    <small className="text-muted">{appt.time_slot || t.booking_details?.no_time_set || 'No time set'}</small>
                  </td>
                  <td>
                    {appt.doctor_name}
                    <br />
                    <small className="text-muted">{appt.specialization}</small>
                  </td>
                  <td>{appt.patient_name}</td>
                  <td>
                    {appt.status === 'Cancelled' ? (
                      <span className="badge bg-secondary">{t.appointments?.cancelled_status || 'Cancelled'}</span>
                    ) : appt.status === 'Completed' ? (
                      <span className="badge bg-info">{t.appointments?.completed || 'Completed'}</span>
                    ) : (
                      <span className="badge bg-success">{t.appointments?.confirmed || 'Booked'}</span>
                    )}
                  </td>
                  <td>
                    <button 
                      type="button" 
                      className="btn btn-sm btn-outline-primary me-2"
                      onClick={() => setSelectedAppt(appt)}
                      data-bs-toggle="modal"
                      data-bs-target="#viewAppointmentModal"
                    >
                      {t.booking_details?.view || 'View'}
                    </button>

                    {appt.status !== 'Cancelled' && (
                      <button 
                        onClick={() => handleCancel(appt.id)}
                        className="btn btn-sm btn-outline-danger"
                      >
                        {t.booking_details?.cancel || 'Cancel'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="alert alert-info">
          {t.appointments?.no_appointments || 'You do not have any appointments yet.'} 
          <Link to="/book" className="alert-link ms-1">{t.dashboard?.book_first || 'Book your first appointment.'}</Link>
        </div>
      )}

      {/* Modal for viewing details */}
      <div className="modal fade" id="viewAppointmentModal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">
                {t.booking_details?.appointment_details || 'Appointment Details'}
              </h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div className="modal-body">
              {selectedAppt && (
                <>
                  <p><strong>{t.booking?.date || 'Date'}:</strong> {selectedAppt.date}</p>
                  <p><strong>{t.booking?.time_slot || 'Time Slot'}:</strong> {selectedAppt.time_slot || t.booking_details?.not_set || 'Not set'}</p>
                  <p><strong>{t.booking?.doctor || 'Doctor'}:</strong> {selectedAppt.doctor_name} ({selectedAppt.specialization})</p>
                  <p><strong>{t.booking?.patient_name || 'Patient'}:</strong> {selectedAppt.patient_name}</p>
                  <p><strong>{t.booking?.patient_email || 'Email'}:</strong> {selectedAppt.email}</p>
                  <p><strong>{t.booking?.patient_phone || 'Phone'}:</strong> {selectedAppt.phone}</p>
                  <p><strong>{t.booking?.status || 'Status'}:</strong> {selectedAppt.status}</p>
                  <p><strong>{t.booking?.message || 'Message'}:</strong><br />{selectedAppt.message || t.booking?.no_info || 'No additional information.'}</p>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">{t.common?.close || 'Close'}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingDetails;
