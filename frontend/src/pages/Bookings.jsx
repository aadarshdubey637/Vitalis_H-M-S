import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';
import { Link } from 'react-router-dom';

const Bookings = () => {
  const { t } = useTranslation();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAppt, setSelectedAppt] = useState(null);

  const fetchAppointments = async () => {
    try {
      const response = await axios.get('/api/appointments');
      setAppointments(response.data);
    } catch (error) {
      console.error('Error fetching appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const handleCancel = async (id) => {
    if (window.confirm(t.booking_details?.confirm_cancel || 'Are you sure you want to cancel this appointment?')) {
      try {
        const response = await axios.post(`/api/cancel-booking/${id}`);
        if (response.data.success) {
          fetchAppointments();
        } else {
          alert(response.data.error || 'Failed to cancel');
        }
      } catch (error) {
        alert(error.response?.data?.error || 'Failed to cancel');
      }
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center text-white">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4">
        <div>
          <h2 className="fw-bold mb-1 text-white">{t.booking_details?.title || 'My Appointments'}</h2>
          <p className="text-muted mb-0">{t.booking_details?.manage_visits || 'View and manage your upcoming visits.'}</p>
        </div>
        <Link to="/book" className="btn btn-primary mt-3 mt-md-0">
          <i className="bi bi-plus-circle me-1"></i> {t.dashboard?.new_appointment || 'New Appointment'}
        </Link>
      </div>

      {appointments.length > 0 ? (
        <div className="table-responsive">
          <table className="table table-dark table-hover align-middle border-secondary">
            <thead>
              <tr className="bg-primary text-white">
                <th className="border-secondary">#</th>
                <th className="border-secondary">{t.booking?.date || 'Date'}</th>
                <th className="border-secondary">{t.booking?.doctor || 'Doctor'}</th>
                <th className="border-secondary">{t.booking?.patient_name || 'Patient'}</th>
                <th className="border-secondary">{t.booking?.status || 'Status'}</th>
                <th className="border-secondary">{t.booking_details?.actions || 'Actions'}</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appt, index) => (
                <tr key={appt.id}>
                  <td className="border-secondary text-muted">{index + 1}</td>
                  <td className="border-secondary text-muted">
                    {appt.date}<br />
                    <small className="text-info">{appt.time_slot || (t.booking_details?.no_time_set || 'No time set')}</small>
                  </td>
                  <td className="border-secondary text-muted">
                    {appt.doctor_name}<br />
                    <small className="text-muted">{appt.doctor_specialization}</small>
                  </td>
                  <td className="border-secondary text-muted">{appt.patient_name}</td>
                  <td className="border-secondary">
                    {appt.status === 'Cancelled' ? (
                      <span className="badge bg-secondary">{t.appointments?.cancelled_status || 'Cancelled'}</span>
                    ) : appt.status === 'Completed' ? (
                      <span className="badge bg-info">{t.appointments?.completed || 'Completed'}</span>
                    ) : (
                      <span className="badge bg-success">{t.appointments?.confirmed || 'Booked'}</span>
                    )}
                  </td>
                  <td className="border-secondary">
                    <button 
                      className="btn btn-sm btn-outline-primary me-2"
                      data-bs-toggle="modal"
                      data-bs-target="#viewAppointmentModal"
                      onClick={() => setSelectedAppt(appt)}
                    >
                      {t.booking_details?.view || 'View'}
                    </button>
                    {appt.status !== 'Cancelled' && (
                      <button 
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => handleCancel(appt.id)}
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
        <div className="alert alert-info bg-dark border-info text-info">
          {t.appointments?.no_appointments || 'You do not have any appointments yet.'} 
          <Link to="/book" className="alert-link ms-1">{t.dashboard?.book_first || 'Book your first appointment.'}</Link>
        </div>
      )}

      {/* Modal for viewing details */}
      <div className="modal fade" id="viewAppointmentModal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content bg-dark text-white border-secondary">
            <div className="modal-header border-secondary">
              <h5 className="modal-title">
                {t.booking_details?.appointment_details || 'Appointment Details'}
              </h5>
              <button type="button" className="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div className="modal-body">
              {selectedAppt && (
                <>
                  <p><strong>{t.booking?.date || 'Date'}:</strong> {selectedAppt.full_date}</p>
                  <p><strong>{t.booking?.time_slot || 'Time Slot'}:</strong> {selectedAppt.time_slot || (t.booking_details?.not_set || 'Not set')}</p>
                  <p><strong>{t.booking?.doctor || 'Doctor'}:</strong> {selectedAppt.doctor_name} ({selectedAppt.doctor_specialization})</p>
                  <p><strong>{t.booking?.patient_name || 'Patient'}:</strong> {selectedAppt.patient_name}</p>
                  <p><strong>{t.booking?.patient_email || 'Email'}:</strong> {selectedAppt.email}</p>
                  <p><strong>{t.booking?.patient_phone || 'Phone'}:</strong> {selectedAppt.phone}</p>
                  <p><strong>{t.booking?.status || 'Status'}:</strong> {selectedAppt.status}</p>
                  <p><strong>{t.booking?.message || 'Message'}:</strong><br />{selectedAppt.message || (t.booking?.no_info || 'No additional information.')}</p>
                </>
              )}
            </div>
            <div className="modal-footer border-secondary">
              <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">{t.common?.close || 'Close'}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Bookings;
