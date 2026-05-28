import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';

const AdminDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  const [stats, setStats] = useState({ total: 0, today: 0, upcoming: 0, cancelled: 0 });
  const [pendingHospitals, setPendingHospitals] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Hospital Management State
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [currentHospital, setCurrentHospital] = useState(null);
  const [hospitalFormData, setHospitalFormData] = useState({
    name: '',
    location: '',
    rating: 0.0,
    description: '',
    phone: '',
    facilities: ''
  });
  const [hospitalImage, setHospitalImage] = useState(null);

  const fetchAdminData = async () => {
    try {
      const response = await axios.get('/admin', {
        withCredentials: true,
        headers: { 'Accept': 'application/json' }
      });
      setStats(response.data.stats);
      setPendingHospitals(response.data.pending_hospitals);
      setHospitals(response.data.hospitals);
      setRecentAppointments(response.data.recent_appointments);
      setDoctors(response.data.doctors);
    } catch (err) {
      if (err.response && err.response.status === 401) {
        navigate('/login');
      } else if (err.response && err.response.status === 403) {
        navigate('/');
      } else {
        setError('Failed to fetch admin data');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleApproveHospital = async (hospitalId) => {
    try {
      await axios.post(`/admin/approve_hospital/${hospitalId}`, {}, { withCredentials: true });
      fetchAdminData();
    } catch (err) {
      alert('Failed to approve hospital');
    }
  };

  const handleHospitalChange = (e) => {
    const { name, value } = e.target;
    setHospitalFormData({
      ...hospitalFormData,
      [name]: value
    });
  };

  const handleFileChange = (e) => {
    setHospitalImage(e.target.files[0]);
  };

  const handleAddHospital = async (e) => {
    e.preventDefault();
    const data = new FormData();
    Object.keys(hospitalFormData).forEach(key => data.append(key, hospitalFormData[key]));
    if (hospitalImage) data.append('image', hospitalImage);

    try {
      await axios.post('/admin/add_hospital', data, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setShowAddModal(false);
      fetchAdminData();
      resetHospitalForm();
    } catch (err) {
      alert('Failed to add hospital');
    }
  };

  const handleEditHospital = async (e) => {
    e.preventDefault();
    const data = new FormData();
    Object.keys(hospitalFormData).forEach(key => data.append(key, hospitalFormData[key]));
    if (hospitalImage) data.append('image', hospitalImage);

    try {
      await axios.post(`/admin/edit_hospital/${currentHospital.id}`, data, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setShowEditModal(false);
      fetchAdminData();
      resetHospitalForm();
    } catch (err) {
      alert('Failed to update hospital');
    }
  };

  const openEditModal = (hospital) => {
    setCurrentHospital(hospital);
    setHospitalFormData({
      name: hospital.name,
      location: hospital.location,
      rating: hospital.rating || 0.0,
      description: hospital.description || '',
      phone: hospital.phone || '',
      facilities: hospital.facilities || ''
    });
    setShowEditModal(true);
  };

  const resetHospitalForm = () => {
    setHospitalFormData({
      name: '',
      location: '',
      rating: 0.0,
      description: '',
      phone: '',
      facilities: ''
    });
    setHospitalImage(null);
    setCurrentHospital(null);
  };

  const handleRejectHospital = async (hospitalId) => {
    if (window.confirm(t.admin?.confirm_reject || 'Are you sure you want to reject this registration?')) {
      try {
        await axios.post(`/admin/reject_hospital/${hospitalId}`, {}, { withCredentials: true });
        fetchAdminData();
      } catch (err) {
        alert('Failed to reject hospital');
      }
    }
  };

  const handleCompleteAppointment = async (apptId) => {
    try {
      await axios.post(`/admin/complete_appointment/${apptId}`, {}, { withCredentials: true });
      fetchAdminData();
    } catch (err) {
      alert('Failed to complete appointment');
    }
  };

  const handleDeleteHospital = async (hospitalId) => {
    if (window.confirm(t.messages?.confirmation_required || 'Are you sure?')) {
      try {
        await axios.post(`/admin/delete_hospital/${hospitalId}`, {}, { withCredentials: true });
        fetchAdminData();
      } catch (err) {
        alert('Failed to delete hospital');
      }
    }
  };

  if (loading) return <div className="text-center py-5"><div className="spinner-border text-primary" role="status"></div></div>;
  if (error) return <div className="container py-5 text-center text-danger"><h3>{error}</h3><Link to="/" className="btn btn-primary mt-3">Go Home</Link></div>;

  return (
    <div className="container py-5">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">{t.admin?.title || 'Admin Panel'}</h2>
          <p className="text-intro mb-0">{t.admin?.overview_subtitle || 'Hospital-wide overview of appointments.'}</p>
        </div>
        <div className="mt-3 mt-md-0 d-flex gap-2">
          <Link to="/book" className="btn btn-primary btn-sm">
            <i className="bi bi-calendar-plus me-1"></i> {t.admin?.book_for_patient || 'Book for a patient'}
          </Link>
          <Link to="/bookings" className="btn btn-outline-primary btn-sm">
            <i className="bi bi-list-ul me-1"></i> {t.admin?.my_bookings || 'My bookings'}
          </Link>
        </div>
      </div>

      {/* Admin stats */}
      <div className="row g-3 mb-4">
        <div className="col-md-3">
          <div className="card h-100 shadow-sm dashboard-stat bg-auth-card border-secondary border-opacity-25">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-intro small text-muted">{t.dashboard?.total_appointments || 'Total Appointments'}</span>
                <i className="bi bi-clipboard2-pulse text-sky"></i>
              </div>
              <h3 className="mb-0 text-white">{stats.total}</h3>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card h-100 shadow-sm dashboard-stat bg-auth-card border-secondary border-opacity-25">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-intro small text-muted">{t.dashboard?.today || 'Today'}</span>
                <i className="bi bi-calendar-day text-success"></i>
              </div>
              <h3 className="mb-0 text-white">{stats.today}</h3>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card h-100 shadow-sm dashboard-stat bg-auth-card border-secondary border-opacity-25">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="text-intro small text-muted">{t.dashboard?.upcoming || 'Upcoming'}</span>
                <i className="bi bi-calendar3 text-sky"></i>
              </div>
              <h3 className="mb-0 text-white">{stats.upcoming}</h3>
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

      {/* Hospital Approval System */}
      <div className="row g-4 mt-2 mb-5">
        <div className="col-12">
          <div className="card bg-auth-card border-secondary shadow-lg rounded-4 overflow-hidden">
            <div className="card-header bg-dark border-secondary p-4 d-flex justify-content-between align-items-center">
              <h5 className="fw-bold mb-0 text-white"><i className="bi bi-building-check text-primary me-2"></i>{t.admin?.pending_registrations || 'Pending Hospital Registrations'}</h5>
              <span className="badge bg-primary-soft-v2 text-primary rounded-pill px-3">
                {(t.admin?.pending_count || '{count} Pending').replace('{count}', pendingHospitals.length)}
              </span>
            </div>
            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="table table-dark table-hover mb-0 align-middle">
                  <thead className="table-light text-dark">
                    <tr>
                      <th className="ps-4 py-3">{t.admin?.hospital_name || 'Hospital Name'}</th>
                      <th>{t.admin?.license_no || 'License No.'}</th>
                      <th>{t.admin?.contact || 'Contact'}</th>
                      <th>{t.admin?.location || 'Location'}</th>
                      <th>{t.admin?.documents || 'Documents'}</th>
                      <th className="text-end pe-4">{t.admin?.actions || 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingHospitals.length > 0 ? (
                      pendingHospitals.map(hospital => (
                        <tr key={hospital.id}>
                          <td className="ps-4 fw-bold">{hospital.name}</td>
                          <td><code>{hospital.license_number}</code></td>
                          <td>{hospital.phone}</td>
                          <td><small className="text-muted">{hospital.location}</small></td>
                          <td>
                            {hospital.license_image ? (
                              <a href={`/static/image/${hospital.license_image}`} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-info rounded-pill px-3 py-1 x-small">
                                <i className="bi bi-eye me-1"></i>{t.admin?.view_license || 'View License'}
                              </a>
                            ) : (
                              <span className="text-danger x-small">{t.admin?.no_image || 'No Image'}</span>
                            )}
                          </td>
                          <td className="text-end pe-4">
                            <div className="d-flex justify-content-end gap-2">
                              <button onClick={() => handleApproveHospital(hospital.id)} className="btn btn-sm btn-success rounded-pill px-3">{t.admin?.approve || 'Approve'}</button>
                              <button onClick={() => handleRejectHospital(hospital.id)} className="btn btn-sm btn-outline-danger rounded-pill px-3">{t.admin?.reject || 'Reject'}</button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="text-center py-5 text-muted">
                          <i className="bi bi-check-circle-fill text-success fs-1 mb-3 d-block"></i>
                          {t.admin?.no_pending || 'No pending hospital registrations at the moment.'}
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

      <div className="row g-4 mb-4">
        {/* Hospitals Column */}
        <div className="col-lg-4">
          <div className="card shadow-sm h-100 dashboard-panel bg-auth-card border-secondary border-opacity-25">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="card-title mb-0 text-white">{t.admin?.manage_hospitals || 'Manage Hospitals'}</h5>
                <button 
                  className="btn btn-primary btn-sm rounded-pill px-3"
                  onClick={() => { resetHospitalForm(); setShowAddModal(true); }}
                >
                  <i className="bi bi-plus-lg me-1"></i> {t.admin?.add_hospital || 'Add Hospital'}
                </button>
              </div>
              {hospitals.length > 0 ? (
                <div className="list-group list-group-flush">
                  {hospitals.map(hospital => (
                    <div key={hospital.id} className="list-group-item bg-transparent px-0 border-soft">
                      <div className="d-flex justify-content-between align-items-center">
                        <div className="d-flex align-items-center gap-3">
                          <div className="ratio ratio-1x1 rounded-circle overflow-hidden shadow-sm" style={{ width: '40px', height: '40px' }}>
                            {hospital.image_filename ? (
                              <img src={`/static/image/${hospital.image_filename}`} className="w-100 h-100 object-fit-cover" alt={hospital.name} />
                            ) : (
                              <div className="bg-secondary d-flex align-items-center justify-content-center text-white h-100">
                                <i className="bi bi-building x-small"></i>
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="fw-bold small text-white">{hospital.name}</div>
                            <div className="text-intro x-small text-muted">{hospital.location}</div>
                          </div>
                        </div>
                        <div className="d-flex gap-2">
                          <button 
                            className="btn btn-link text-sky p-0" 
                            title={t.common?.edit || 'Edit hospital'} 
                            onClick={() => openEditModal(hospital)}
                          >
                            <i className="bi bi-pencil"></i>
                          </button>
                          <button className="btn btn-link text-danger p-0" title={t.common?.delete || 'Delete hospital'} onClick={() => handleDeleteHospital(hospital.id)}>
                            <i className="bi bi-trash"></i>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-intro mb-0 text-muted">{t.admin?.no_hospitals || 'No hospitals found.'}</p>
              )}
            </div>
          </div>
        </div>

        {/* Appointments Column */}
        <div className="col-lg-8">
          <div className="card shadow-sm h-100 dashboard-panel bg-auth-card border-secondary border-opacity-25">
            <div className="card-body">
              <h5 className="card-title mb-3 text-white">{t.admin?.recent_appointments || 'Recent appointments'}</h5>
              {recentAppointments.length > 0 ? (
                <div className="table-responsive">
                  <table className="table table-dark table-sm align-middle mb-0">
                    <thead>
                      <tr>
                        <th>{t.booking?.date || 'Date'}</th>
                        <th>{t.booking?.patient_name || 'Patient'}</th>
                        <th>{t.booking?.doctor || 'Doctor'}</th>
                        <th>{t.booking?.status || 'Status'}</th>
                        <th>{t.admin?.actions || 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentAppointments.map(appt => (
                        <tr key={appt.id}>
                          <td>{appt.date}</td>
                          <td>{appt.patient_name}</td>
                          <td>{appt.doctor_name} ({appt.specialization})</td>
                          <td>
                            {appt.status === 'Cancelled' ? (
                              <span className="badge bg-secondary">{t.appointments?.cancelled || 'Cancelled'}</span>
                            ) : appt.status === 'Completed' ? (
                              <span className="badge bg-info">{t.appointments?.completed || 'Completed'}</span>
                            ) : (
                              <span className="badge bg-success">{t.appointments?.confirmed || 'Booked'}</span>
                            )}
                          </td>
                          <td>
                            {appt.status === 'Booked' ? (
                              <button onClick={() => handleCompleteAppointment(appt.id)} className="btn btn-sm btn-outline-success">
                                {t.admin?.mark_as_done || 'Mark as Done'}
                              </button>
                            ) : (
                              <span className="text-intro small text-muted">{t.admin?.no_action || 'No action'}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-intro mb-0 text-muted">{t.admin?.no_appointments || 'No appointments found.'}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add Hospital Modal */}
      {showAddModal && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content bg-auth-card border-secondary text-white">
              <div className="modal-header border-secondary">
                <h5 className="modal-title">{t.admin?.add_new_hospital || 'Add New Hospital'}</h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setShowAddModal(false)}></button>
              </div>
              <form onSubmit={handleAddHospital}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label small text-muted">{t.admin?.hospital_name || 'Hospital Name'}</label>
                    <input type="text" name="name" className="form-control bg-dark border-secondary text-white" value={hospitalFormData.name} onChange={handleHospitalChange} required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">{t.admin?.location || 'Location'}</label>
                    <input type="text" name="location" className="form-control bg-dark border-secondary text-white" value={hospitalFormData.location} onChange={handleHospitalChange} required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">{t.admin?.phone || 'Phone'}</label>
                    <input type="text" name="phone" className="form-control bg-dark border-secondary text-white" value={hospitalFormData.phone} onChange={handleHospitalChange} />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">{t.admin?.rating || 'Rating (0-5)'}</label>
                    <input type="number" step="0.1" min="0" max="5" name="rating" className="form-control bg-dark border-secondary text-white" value={hospitalFormData.rating} onChange={handleHospitalChange} />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">{t.admin?.description || 'Description'}</label>
                    <textarea name="description" className="form-control bg-dark border-secondary text-white" rows="3" value={hospitalFormData.description} onChange={handleHospitalChange}></textarea>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">{t.admin?.facilities || 'Facilities (comma separated)'}</label>
                    <input type="text" name="facilities" className="form-control bg-dark border-secondary text-white" value={hospitalFormData.facilities} onChange={handleHospitalChange} />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">{t.admin?.hospital_image || 'Hospital Image'}</label>
                    <input type="file" className="form-control bg-dark border-secondary text-white" onChange={handleFileChange} accept="image/*" />
                  </div>
                </div>
                <div className="modal-footer border-secondary">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowAddModal(false)}>{t.common?.cancel || 'Cancel'}</button>
                  <button type="submit" className="btn btn-primary">{t.admin?.add_hospital || 'Add Hospital'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Hospital Modal */}
      {showEditModal && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content bg-auth-card border-secondary text-white">
              <div className="modal-header border-secondary">
                <h5 className="modal-title">{t.admin?.edit_hospital || 'Edit Hospital'}</h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setShowEditModal(false)}></button>
              </div>
              <form onSubmit={handleEditHospital}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label small text-muted">{t.admin?.hospital_name || 'Hospital Name'}</label>
                    <input type="text" name="name" className="form-control bg-dark border-secondary text-white" value={hospitalFormData.name} onChange={handleHospitalChange} required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">{t.admin?.location || 'Location'}</label>
                    <input type="text" name="location" className="form-control bg-dark border-secondary text-white" value={hospitalFormData.location} onChange={handleHospitalChange} required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">{t.admin?.phone || 'Phone'}</label>
                    <input type="text" name="phone" className="form-control bg-dark border-secondary text-white" value={hospitalFormData.phone} onChange={handleHospitalChange} />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">{t.admin?.rating || 'Rating (0-5)'}</label>
                    <input type="number" step="0.1" min="0" max="5" name="rating" className="form-control bg-dark border-secondary text-white" value={hospitalFormData.rating} onChange={handleHospitalChange} />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">{t.admin?.description || 'Description'}</label>
                    <textarea name="description" className="form-control bg-dark border-secondary text-white" rows="3" value={hospitalFormData.description} onChange={handleHospitalChange}></textarea>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">{t.admin?.facilities || 'Facilities (comma separated)'}</label>
                    <input type="text" name="facilities" className="form-control bg-dark border-secondary text-white" value={hospitalFormData.facilities} onChange={handleHospitalChange} />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small text-muted">{t.admin?.hospital_image || 'Hospital Image (Leave empty to keep current)'}</label>
                    <input type="file" className="form-control bg-dark border-secondary text-white" onChange={handleFileChange} accept="image/*" />
                  </div>
                </div>
                <div className="modal-footer border-secondary">
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowEditModal(false)}>{t.common?.cancel || 'Cancel'}</button>
                  <button type="submit" className="btn btn-primary">{t.admin?.save_changes || 'Save Changes'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
