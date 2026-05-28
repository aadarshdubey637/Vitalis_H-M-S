import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';

const Book = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [availabilityStatus, setAvailabilityStatus] = useState(null);
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  
  const [formData, setFormData] = useState({
    patient_name: '',
    email: '',
    phone: '',
    doctor_id: searchParams.get('doctor_id') || '',
    date: '',
    time_slot: '',
    message: ''
  });

  const [todayDate, setTodayDate] = useState('');

  useEffect(() => {
    const fetchBookingData = async () => {
      try {
        const response = await axios.get('/book', {
          withCredentials: true,
          headers: { 'Accept': 'application/json' }
        });
        setDoctors(response.data.doctors);
        setFormData(prev => ({
          ...prev,
          patient_name: response.data.current_user.name,
          email: response.data.current_user.email
        }));
        setTodayDate(response.data.today_date);
      } catch (err) {
        if (err.response && err.response.status === 401) {
          navigate('/login');
        } else {
          setError('Failed to load booking data');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchBookingData();
  }, [navigate]);

  const checkAvailability = async () => {
    if (formData.doctor_id && formData.date && formData.time_slot) {
      setCheckingAvailability(true);
      try {
        const response = await axios.post('/check-availability', {
          doctor_id: formData.doctor_id,
          date: formData.date,
          time_slot: formData.time_slot
        }, { withCredentials: true });
        
        if (response.data.available) {
          setAvailabilityStatus({ type: 'success', message: t.booking?.slot_available || 'Slot available!' });
        } else {
          setAvailabilityStatus({ type: 'danger', message: t.booking?.already_booked || 'Already booked! Please choose another slot.' });
        }
      } catch (err) {
        setAvailabilityStatus({ type: 'warning', message: t.booking?.error_checking || 'Error checking availability.' });
      } finally {
        setCheckingAvailability(false);
      }
    }
  };

  useEffect(() => {
    checkAvailability();
  }, [formData.doctor_id, formData.date, formData.time_slot]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post('/book', formData, {
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' }
      });
      if (response.data.success) {
        navigate('/bookings');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to book appointment');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  if (loading) return <div className="text-center py-5"><div className="spinner-border text-primary" role="status"></div></div>;
  if (error) return <div className="container py-5 text-center text-danger"><h3>{error}</h3></div>;

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="card shadow-sm bg-auth-card border-secondary">
            <div className="card-body p-4">
              <h3 className="card-title mb-3 text-center text-white">{t.booking?.book_an_appointment || 'Book an Appointment'}</h3>
              <p className="text-muted text-center mb-4">
                {t.booking?.fill_details_subtitle || 'Fill in the details below to schedule your visit with our specialists.'}
              </p>

              <form onSubmit={handleSubmit}>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label htmlFor="patient_name" className="form-label text-white">{t.booking?.patient_name || 'Patient Name'}</label>
                    <input 
                      type="text" 
                      className="form-control bg-dark border-secondary text-white" 
                      id="patient_name" 
                      name="patient_name"
                      value={formData.patient_name} 
                      onChange={handleChange}
                      required 
                    />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="email" className="form-label text-white">{t.booking?.patient_email || 'Email'}</label>
                    <input 
                      type="email" 
                      className="form-control bg-dark border-secondary text-white" 
                      id="email" 
                      name="email"
                      value={formData.email} 
                      onChange={handleChange}
                      required 
                    />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="phone" className="form-label text-white">{t.booking?.patient_phone || 'Phone'}</label>
                    <input 
                      type="tel" 
                      className="form-control bg-dark border-secondary text-white" 
                      id="phone" 
                      name="phone" 
                      placeholder="+91-XXXXXXXXXX" 
                      value={formData.phone}
                      onChange={handleChange}
                      required 
                    />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="doctor_id" className="form-label text-white">{t.booking?.doctor || 'Doctor'}</label>
                    <select 
                      className="form-select bg-dark border-secondary text-white" 
                      id="doctor_id" 
                      name="doctor_id" 
                      value={formData.doctor_id}
                      onChange={handleChange}
                      required
                    >
                      <option value="">{t.booking?.select_doctor || 'Select Doctor'}</option>
                      {doctors.map(doctor => (
                        <option key={doctor.id} value={doctor.id}>
                          {doctor.name} ({doctor.specialization})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="date" className="form-label text-white">{t.booking?.preferred_date || 'Preferred Date'}</label>
                    <input 
                      type="date" 
                      className="form-control bg-dark border-secondary text-white" 
                      id="date" 
                      name="date" 
                      value={formData.date}
                      onChange={handleChange}
                      required 
                      min={todayDate} 
                    />
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="time_slot" className="form-label text-white">{t.booking?.time_slot || 'Time Slot'}</label>
                    <select 
                      className="form-select bg-dark border-secondary text-white" 
                      id="time_slot" 
                      name="time_slot" 
                      value={formData.time_slot}
                      onChange={handleChange}
                      required
                    >
                      <option value="">{t.booking?.select_time_slot || 'Select Time Slot'}</option>
                      <option value="10:00 AM">10:00 AM</option>
                      <option value="11:00 AM">11:00 AM</option>
                      <option value="12:00 PM">12:00 PM</option>
                      <option value="02:00 PM">02:00 PM</option>
                      <option value="03:00 PM">03:00 PM</option>
                      <option value="04:00 PM">04:00 PM</option>
                    </select>
                    <div id="availability-status" className="form-text mt-1 small">
                      {checkingAvailability ? (
                        <span className="text-muted"><i className="bi bi-hourglass-split me-1"></i> {t.booking?.checking_availability || 'Checking availability...'}</span>
                      ) : availabilityStatus && (
                        <span className={`text-${availabilityStatus.type}`}>
                          <i className={`bi bi-${availabilityStatus.type === 'success' ? 'check-circle-fill' : 'x-circle-fill'} me-1`}></i> 
                          {availabilityStatus.message}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="col-12">
                    <label htmlFor="message" className="form-label text-white">{t.booking?.message_optional || 'Message / Symptoms (optional)'}</label>
                    <textarea 
                      className="form-control bg-dark border-secondary text-white" 
                      id="message" 
                      name="message" 
                      rows="3"
                      placeholder={t.booking?.placeholder_concern || 'Briefly describe your concern'}
                      value={formData.message}
                      onChange={handleChange}
                    ></textarea>
                  </div>
                </div>
                <div className="d-grid mt-4">
                  <button 
                    type="submit" 
                    id="submit-booking" 
                    className="btn btn-primary btn-lg"
                    disabled={availabilityStatus?.type === 'danger'}
                  >
                    <i className="bi bi-calendar-check me-1"></i> {t.booking?.confirm_booking || 'Confirm Booking'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Book;
