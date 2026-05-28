import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';

const HospitalDashboard = () => {
  const { licenseNumber } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [hospital, setHospital] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('doctors');
  
  // Doctor Management State
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [currentDoctor, setCurrentDoctor] = useState(null);
  const [doctorFormData, setDoctorFormData] = useState({
    name: '',
    specialization: '',
    fees: 500,
    available: true,
    timings: '',
    experience: 0,
    recommendation_rate: 85,
    bio: ''
  });
  const [doctorImage, setDoctorImage] = useState(null);

  const fetchHospitalData = async () => {
    try {
      const response = await axios.get(`/hospital-status/${licenseNumber}`, {
        withCredentials: true,
        headers: { 'Accept': 'application/json' }
      });
      setHospital(response.data);
    } catch (err) {
      setError('Failed to fetch hospital data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHospitalData();
  }, [licenseNumber]);

  const handleDoctorChange = (e) => {
    const { name, value, type, checked } = e.target;
    setDoctorFormData({
      ...doctorFormData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleFileChange = (e) => {
    setDoctorImage(e.target.files[0]);
  };

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    const data = new FormData();
    Object.keys(doctorFormData).forEach(key => data.append(key, doctorFormData[key]));
    if (doctorImage) data.append('doctor_image', doctorImage);

    try {
      await axios.post(`/hospital/add-doctor/${hospital.id}`, data, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setShowAddModal(false);
      fetchHospitalData();
      resetDoctorForm();
    } catch (err) {
      alert('Failed to add doctor');
    }
  };

  const handleEditDoctor = async (e) => {
    e.preventDefault();
    const data = new FormData();
    Object.keys(doctorFormData).forEach(key => data.append(key, doctorFormData[key]));
    if (doctorImage) data.append('doctor_image', doctorImage);

    try {
      await axios.post(`/hospital/edit-doctor/${currentDoctor.id}`, data, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setShowEditModal(false);
      fetchHospitalData();
      resetDoctorForm();
    } catch (err) {
      alert('Failed to update doctor');
    }
  };

  const handleDeleteDoctor = async (doctorId) => {
    if (window.confirm(t.hospital_dashboard?.delete_confirm || 'Remove this doctor?')) {
      try {
        await axios.post(`/hospital/delete-doctor/${doctorId}`, {}, { withCredentials: true });
        fetchHospitalData();
      } catch (err) {
        alert('Failed to delete doctor');
      }
    }
  };

  const openEditModal = (doctor) => {
    setCurrentDoctor(doctor);
    setDoctorFormData({
      name: doctor.name,
      specialization: doctor.specialization,
      fees: doctor.fees,
      available: doctor.available,
      timings: doctor.timings || '',
      experience: doctor.experience,
      recommendation_rate: doctor.recommendation_rate,
      bio: doctor.bio || ''
    });
    setShowEditModal(true);
  };

  const resetDoctorForm = () => {
    setDoctorFormData({
      name: '',
      specialization: '',
      fees: 500,
      available: true,
      timings: '',
      experience: 0,
      recommendation_rate: 85,
      bio: ''
    });
    setDoctorImage(null);
    setCurrentDoctor(null);
  };

  if (loading) return <div className="text-center py-5"><div className="spinner-border text-primary" role="status"></div></div>;
  if (error) return <div className="container py-5 text-center text-danger"><h3>{error}</h3><Link to="/" className="btn btn-primary mt-3">Go Home</Link></div>;
  if (!hospital) return null;

  if (!hospital.is_approved) {
    return (
      <div className="container py-4">
        <div className="row justify-content-center py-5">
          <div className="col-lg-8 text-center">
            <div className="card bg-auth-card border-warning border-opacity-25 shadow-lg rounded-4 p-5">
              <div className="mb-4">
                <div className="display-1 text-warning mb-3">
                  <i className="bi bi-clock-history"></i>
                </div>
                <h2 className="fw-bold text-white mb-2">{t.hospital_dashboard?.registration_pending || 'Registration Pending Approval'}</h2>
                <p className="text-muted">
                  {(t.hospital_dashboard?.hello_name || 'Hello, {name}!').replace('{name}', hospital.name)} {t.hospital_dashboard?.under_review || 'Your application is currently under review by our administration team.'}
                </p>
              </div>
              
              <div className="alert bg-dark border-secondary rounded-4 p-4 text-start mb-4">
                <h6 className="text-warning fw-bold mb-3"><i className="bi bi-info-circle-fill me-2"></i> {t.hospital_dashboard?.current_status || 'Current Status'}</h6>
                <ul className="text-muted small mb-0 ps-3">
                  <li className="mb-2">{(t.hospital_dashboard?.license_id_verify || 'Your license ID #{license} is being verified.').replace('{license}', hospital.license_number)}</li>
                  <li className="mb-2">{t.hospital_dashboard?.process_time || 'This process usually takes 24 to 48 hours.'}</li>
                  <li>{t.hospital_dashboard?.process_desc || 'Once approved, you will get access to the full dashboard and doctor management system.'}</li>
                </ul>
              </div>
              
              <div className="d-flex justify-content-center gap-3">
                <Link to="/" className="btn btn-outline-secondary rounded-pill px-4">
                  <i className="bi bi-house-door me-1"></i> {t.hospital_dashboard?.return_home || 'Return Home'}
                </Link>
                <button className="btn btn-primary rounded-pill px-4" onClick={() => window.location.reload()}>
                  <i className="bi bi-arrow-clockwise me-1"></i> {t.hospital_dashboard?.check_again || 'Check Again'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <div className="row">
        {/* Header Section */}
        <div className="col-12 mb-4">
          <div className="card bg-auth-card border-secondary shadow-sm rounded-4 p-4">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
              <div>
                <h3 className="fw-bold text-white mb-1">{(t.hospital_dashboard?.welcome_back_name || 'Welcome back, {name}!').replace('{name}', hospital.name)}</h3>
                <p className="text-muted mb-0"><i className="bi bi-geo-alt-fill text-primary me-1"></i> {hospital.location} | <span className="text-success small fw-bold">{t.hospital_dashboard?.approved_active || 'APPROVED & ACTIVE'}</span></p>
              </div>
              <div className="d-flex gap-2">
                <Link to="/doctor/login" className="btn btn-outline-warning rounded-pill px-4">
                  <i className="bi bi-person-badge me-1"></i> {t.hospital_dashboard?.doctor_login || 'Doctor Login'}
                </Link>
                <Link to={`/hospital/${hospital.id}`} className="btn btn-outline-primary rounded-pill px-4">
                  <i className="bi bi-eye me-1"></i> {t.hospital_dashboard?.public_page || 'Public Page'}
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="col-md-4 mb-4">
          <div className="card bg-auth-card border-secondary shadow-sm rounded-4 p-4 h-100 text-center">
            <div className="text-primary mb-2 display-6"><i className="bi bi-people-fill"></i></div>
            <h2 className="fw-bold text-white mb-0">{hospital.doctors?.length || 0}</h2>
            <p className="text-muted small mb-0">{t.hospital_dashboard?.total_doctors || 'Total Doctors'}</p>
          </div>
        </div>
        <div className="col-md-4 mb-4">
          <div className="card bg-auth-card border-secondary shadow-sm rounded-4 p-4 h-100 text-center">
            <div className="text-success mb-2 display-6"><i className="bi bi-calendar-check-fill"></i></div>
            <h2 className="fw-bold text-white mb-0">{hospital.appointments?.length || 0}</h2>
            <p className="text-muted small mb-0">{t.hospital_dashboard?.appointments || 'Total Appointments'}</p>
          </div>
        </div>
        <div className="col-md-4 mb-4">
          <div className="card bg-auth-card border-secondary shadow-sm rounded-4 p-4 h-100 text-center">
            <div className="text-warning mb-2 display-6"><i className="bi bi-star-fill"></i></div>
            <h2 className="fw-bold text-white mb-0">{hospital.rating}</h2>
            <p className="text-muted small mb-0">{t.hospital_dashboard?.avg_rating || 'Avg Rating'}</p>
          </div>
        </div>

        {/* Main Content Area with Tabs */}
        <div className="col-12">
          <div className="card bg-auth-card border-secondary shadow-lg rounded-4 overflow-hidden">
            <div className="card-header bg-dark border-secondary p-0">
              <ul className="nav nav-tabs border-0 px-3 pt-3" role="tablist">
                <li className="nav-item">
                  <button 
                    className={`nav-link border-0 text-white rounded-top-4 px-4 py-3 ${activeTab === 'doctors' ? 'active bg-primary' : ''}`} 
                    onClick={() => setActiveTab('doctors')}
                  >
                    <i className="bi bi-people-fill me-2"></i> {t.hospital_dashboard?.doctor_mgmt || 'Doctor Management'}
                  </button>
                </li>
                <li className="nav-item">
                  <button 
                    className={`nav-link border-0 text-white rounded-top-4 px-4 py-3 ${activeTab === 'appointments' ? 'active bg-primary' : ''}`} 
                    onClick={() => setActiveTab('appointments')}
                  >
                    <i className="bi bi-calendar-event-fill me-2"></i> {t.hospital_dashboard?.appointments || 'Appointments'}
                  </button>
                </li>
                <li className="nav-item">
                  <button 
                    className={`nav-link border-0 text-white rounded-top-4 px-4 py-3 ${activeTab === 'details' ? 'active bg-primary' : ''}`} 
                    onClick={() => setActiveTab('details')}
                  >
                    <i className="bi bi-info-circle-fill me-2"></i> {t.hospital_dashboard?.profile_details || 'Profile Details'}
                  </button>
                </li>
              </ul>
            </div>
            
            <div className="tab-content p-4">
              {activeTab === 'doctors' && (
                <div className="tab-pane fade show active">
                  <div className="d-flex justify-content-between align-items-center mb-4">
                    <h5 className="fw-bold text-white mb-0">{t.hospital_dashboard?.manage_specialists || 'Manage Your Specialists'}</h5>
                    <button className="btn btn-primary rounded-pill px-4" onClick={() => { resetDoctorForm(); setShowAddModal(true); }}>
                      <i className="bi bi-plus-lg me-1"></i> {t.hospital_dashboard?.add_doctor || 'Add Doctor'}
                    </button>
                  </div>
                  
                  <div className="row g-4">
                    {hospital.doctors?.length > 0 ? (
                      hospital.doctors.map(doctor => (
                        <div key={doctor.id} className="col-xl-4 col-md-6">
                          <div className="card bg-dark border-secondary border-opacity-25 rounded-4 h-100 doctor-manage-card">
                            <div className="card-body p-4">
                              <div className="d-flex align-items-start justify-content-between mb-3">
                                <div className="avatar-lg rounded-circle bg-primary bg-opacity-10 d-flex align-items-center justify-content-center text-primary fw-bold overflow-hidden" style={{ width: '65px', height: '65px' }}>
                                  {doctor.image_filename ? (
                                    <img src={`/static/image/${doctor.image_filename}`} className="w-100 h-100 object-fit-cover" alt={doctor.name} />
                                  ) : (
                                    <span className="fs-3">{doctor.name[0]}</span>
                                  )}
                                </div>
                                <div className="dropdown">
                                  <button className="btn btn-link text-muted p-0" data-bs-toggle="dropdown">
                                    <i className="bi bi-three-dots-vertical"></i>
                                  </button>
                                  <ul className="dropdown-menu dropdown-menu-dark dropdown-menu-end border-secondary">
                                    <li><button className="dropdown-item small" onClick={() => openEditModal(doctor)}><i className="bi bi-pencil me-2"></i>{t.hospital_dashboard?.edit_profile || 'Edit Profile'}</button></li>
                                    <li><hr className="dropdown-divider border-secondary" /></li>
                                    <li><button className="dropdown-item small text-danger" onClick={() => handleDeleteDoctor(doctor.id)}><i className="bi bi-trash me-2"></i>{t.hospital_dashboard?.delete || 'Delete'}</button></li>
                                  </ul>
                                </div>
                              </div>

                              <h6 className="text-white fw-bold mb-1">Dr. {doctor.name}</h6>
                              <p className="text-primary x-small fw-bold mb-3"><i className="bi bi-stethoscope me-1"></i>{doctor.specialization}</p>
                              
                              <div className="d-flex flex-column gap-2 mb-4">
                                <div className="d-flex justify-content-between align-items-center">
                                  <span className="text-muted x-small">{t.hospital_dashboard?.fees || 'Fees'}</span>
                                  <span className="text-white small fw-bold">₹{doctor.fees}</span>
                                </div>
                                <div className="d-flex justify-content-between align-items-center">
                                  <span className="text-muted x-small">{t.hospital_dashboard?.experience || 'Experience'}</span>
                                  <span className="text-white small fw-bold">{doctor.experience} {t.hospital_dashboard?.yrs || 'Yrs'}</span>
                                </div>
                                <div className="d-flex justify-content-between align-items-center">
                                  <span className="text-muted x-small">{t.doctor_dashboard?.status || 'Status'}</span>
                                  {doctor.available ? (
                                    <span className="badge bg-success-soft text-success rounded-pill px-2 py-1 x-small">{t.doctor_profile?.available_status || 'AVAILABLE'}</span>
                                  ) : (
                                    <span className="badge bg-danger-soft text-danger rounded-pill px-2 py-1 x-small">{t.doctor_profile?.unavailable_status || 'UNAVAILABLE'}</span>
                                  )}
                                </div>
                              </div>

                              <Link to={`/doctor/${doctor.id}`} className="btn btn-outline-secondary w-100 rounded-pill py-2 x-small fw-bold">
                                <i className="bi bi-person-lines-fill me-1"></i> {t.hospital_dashboard?.view_public_profile || 'View Public Profile'}
                              </Link>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="col-12 text-center py-5 text-muted">
                        <i className="bi bi-people fs-1 mb-3 d-block opacity-25"></i>
                        {t.hospital_dashboard?.no_doctors_added || 'No doctors added yet. Start by adding your first specialist.'}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'appointments' && (
                <div className="tab-pane fade show active">
                  <h5 className="fw-bold text-white mb-4">{t.hospital_dashboard?.patient_appointments || 'Patient Appointments'}</h5>
                  <div className="table-responsive">
                    <table className="table table-dark table-hover mb-0 align-middle border-secondary border-opacity-10">
                      <thead className="bg-secondary bg-opacity-10">
                        <tr>
                          <th className="ps-3 py-3">{t.hospital_dashboard?.patient || 'Patient'}</th>
                          <th className="py-3">{t.hospital_dashboard?.doctor || 'Doctor'}</th>
                          <th className="py-3">{t.hospital_dashboard?.date_time_label || 'Date & Time'}</th>
                          <th className="py-3">{t.doctor_dashboard?.status || 'Status'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {hospital.appointments?.length > 0 ? (
                          hospital.appointments.map(appt => (
                            <tr key={appt.id}>
                              <td className="ps-3 py-3">
                                <span className="text-white fw-bold d-block">{appt.patient_name}</span>
                                <span className="text-muted x-small">{appt.phone}</span>
                              </td>
                              <td className="py-3 text-muted">{appt.doctor_name}</td>
                              <td className="py-3">
                                <span className="text-white d-block small">{appt.date}</span>
                                <span className="text-primary x-small fw-bold">{appt.time_slot}</span>
                              </td>
                              <td className="py-3">
                                <span className="badge bg-primary-soft text-primary rounded-pill px-3 py-1 x-small">
                                  {t.appointments?.[appt.status.toLowerCase()] || appt.status}
                                </span>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="4" className="text-center py-5 text-muted">
                              <i className="bi bi-calendar-x fs-1 mb-3 d-block opacity-25"></i>
                              {t.hospital_dashboard?.no_hosp_appointments || 'No appointments found for your hospital yet.'}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeTab === 'details' && (
                <div className="tab-pane fade show active">
                  <div className="row">
                    <div className="col-md-7">
                      <h5 className="fw-bold text-primary mb-4">{t.hospital_dashboard?.reg_details || 'Registration Details'}</h5>
                      <div className="mb-4">
                        <label className="text-muted small fw-bold d-block mb-1">{t.hospital_dashboard?.hospital_name_label || 'HOSPITAL NAME'}</label>
                        <p className="text-white fw-bold">{hospital.name}</p>
                      </div>
                      <div className="mb-4">
                        <label className="text-muted small fw-bold d-block mb-1">{t.hospital_dashboard?.location_label || 'LOCATION'}</label>
                        <p className="text-white">{hospital.location}</p>
                      </div>
                      <div className="mb-4">
                        <label className="text-muted small fw-bold d-block mb-1">{t.hospital_dashboard?.facilities_label || 'FACILITIES'}</label>
                        <div className="d-flex flex-wrap gap-2 mt-1">
                          {hospital.facilities ? (
                            hospital.facilities.split(',').map((facility, index) => (
                              <span key={index} className="badge bg-dark border border-secondary text-white px-3 py-1 rounded-pill x-small">
                                {facility.trim()}
                              </span>
                            ))
                          ) : (
                            <span className="text-muted small">{t.hospital_dashboard?.no_facilities || 'No facilities listed'}</span>
                          )}
                        </div>
                      </div>
                      <div>
                        <label className="text-muted small fw-bold d-block mb-1">{t.hospital_dashboard?.description_label || 'DESCRIPTION'}</label>
                        <p className="text-muted small">{hospital.description || t.hospital_dashboard?.no_description || 'No description provided.'}</p>
                      </div>
                    </div>
                    <div className="col-md-5">
                      <div className="p-4 rounded-4 bg-dark border border-secondary text-center">
                        <i className="bi bi-file-earmark-check fs-1 text-success mb-2 d-block"></i>
                        <h6 className="text-white mb-1">{t.hospital_dashboard?.verified_license || 'Verified Medical License'}</h6>
                        <p className="text-muted x-small mb-3">#{hospital.license_number}</p>
                        {hospital.license_image && (
                          <a href={`/static/image/${hospital.license_image}`} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-primary rounded-pill px-4">
                            {t.hospital_dashboard?.view_license || 'View License'}
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add/Edit Doctor Modal */}
      {(showAddModal || showEditModal) && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content bg-auth-card border-secondary rounded-4 shadow-lg">
              <div className="modal-header border-secondary p-4">
                <h5 className="modal-title text-white fw-bold">
                  {showAddModal ? (t.hospital_dashboard?.add_doctor || 'Add Doctor') : (t.hospital_dashboard?.edit_doctor_title || 'Edit Doctor Details')}
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => { setShowAddModal(false); setShowEditModal(false); }}></button>
              </div>
              <form onSubmit={showAddModal ? handleAddDoctor : handleEditDoctor}>
                <div className="modal-body p-4">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label text-muted small fw-bold">{t.hospital_dashboard?.doctor_name_label || 'NAME'}</label>
                      <input type="text" className="form-control" name="name" value={doctorFormData.name} onChange={handleDoctorChange} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label text-muted small fw-bold">{t.hospital_dashboard?.specialization_label || 'SPECIALIZATION'}</label>
                      <input type="text" className="form-control" name="specialization" value={doctorFormData.specialization} onChange={handleDoctorChange} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label text-muted small fw-bold">{t.hospital_dashboard?.fees_label || 'FEES (₹)'}</label>
                      <input type="number" className="form-control" name="fees" value={doctorFormData.fees} onChange={handleDoctorChange} required />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label text-muted small fw-bold">{t.hospital_dashboard?.experience_label || 'EXPERIENCE (YRS)'}</label>
                      <input type="number" className="form-control" name="experience" value={doctorFormData.experience} onChange={handleDoctorChange} required />
                    </div>
                    <div className="col-12">
                      <label className="form-label text-muted small fw-bold">{t.hospital_dashboard?.timings_label || 'TIMINGS'}</label>
                      <input type="text" className="form-control" name="timings" placeholder="e.g. 10:00 AM - 04:00 PM" value={doctorFormData.timings} onChange={handleDoctorChange} />
                    </div>
                    <div className="col-12">
                      <label className="form-label text-muted small fw-bold">{t.hospital_dashboard?.bio_label || 'BIO'}</label>
                      <textarea className="form-control" name="bio" rows="2" value={doctorFormData.bio} onChange={handleDoctorChange}></textarea>
                    </div>
                    <div className="col-12">
                      <label className="form-label text-muted small fw-bold">{t.hospital_dashboard?.doctor_image_label || 'DOCTOR IMAGE'}</label>
                      <input type="file" className="form-control" name="doctor_image" onChange={handleFileChange} />
                    </div>
                    <div className="col-12">
                      <div className="form-check form-switch mt-2">
                        <input className="form-check-input" type="checkbox" name="available" checked={doctorFormData.available} onChange={handleDoctorChange} />
                        <label className="form-check-label text-white small">{t.hospital_dashboard?.currently_available || 'Currently Available for Appointments'}</label>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="modal-footer border-secondary p-4">
                  <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={() => { setShowAddModal(false); setShowEditModal(false); }}>{t.common?.cancel || 'Cancel'}</button>
                  <button type="submit" className="btn btn-primary rounded-pill px-4">{t.common?.save || 'Save Changes'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HospitalDashboard;
