import React, { useState } from 'react';
import axios from 'axios';
import { useTranslation } from '../context/LanguageContext';
import { Link } from 'react-router-dom';

const SymptomChecker = () => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    symptoms: '',
    duration: '',
    severity: ''
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await axios.post('/api/symptom-checker', formData, {
        withCredentials: true,
        headers: { 'Accept': 'application/json' }
      });
      setResult(response.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to analyze symptoms. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setFormData({ symptoms: '', duration: '', severity: '' });
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-8">
          <div className="card shadow-sm border-0 rounded-4 overflow-hidden">
            <div className="card-header symptom-checker-header text-white p-4 border-0" style={{ background: 'linear-gradient(135deg, #0d6efd 0%, #0dcaf0 100%)' }}>
              <h2 className="mb-1 fw-bold"><i className="bi bi-robot me-2"></i>{t.symptom_checker?.title || 'AI Symptom Checker'}</h2>
              <p className="mb-0 opacity-75 small">{t.symptom_checker?.subtitle || 'Describe how you feel, and our AI will provide guidance.'}</p>
            </div>
            <div className="card-body p-4 position-relative">
              {loading && (
                <div className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center rounded-4" style={{ zIndex: 10, background: 'rgba(255, 255, 255, 0.9)' }}>
                  <div className="spinner-border mb-3 text-primary" role="status" style={{ width: '3rem', height: '3rem' }}>
                    <span className="visually-hidden">Loading...</span>
                  </div>
                  <h5 className="fw-bold text-primary">{t.symptom_checker?.analyzing || 'AI is Analyzing...'}</h5>
                  <p className="text-muted small">{t.symptom_checker?.please_wait || 'Please wait, checking symptoms with Gemini'}</p>
                </div>
              )}

              {error && (
                <div className="alert alert-danger border-0 rounded-3 mb-4">
                  {error}
                </div>
              )}

              {!result ? (
                <form onSubmit={handleSubmit}>
                  <div className="mb-4">
                    <label htmlFor="symptoms" className="form-label fw-bold">{t.symptom_checker?.enter_symptoms || 'Enter Symptoms'}</label>
                    <textarea
                      className="form-control"
                      id="symptoms"
                      name="symptoms"
                      rows="4"
                      placeholder={t.symptom_checker?.symptoms_placeholder || 'Example: I have a persistent headache and feel dizzy since morning...'}
                      value={formData.symptoms}
                      onChange={handleChange}
                      required
                    ></textarea>
                  </div>

                  <div className="row mb-4">
                    <div className="col-md-6">
                      <label htmlFor="duration" className="form-label fw-bold">{t.symptom_checker?.duration || 'Duration (Optional)'}</label>
                      <input
                        type="text"
                        className="form-control"
                        id="duration"
                        name="duration"
                        placeholder={t.symptom_checker?.duration_placeholder || 'e.g., 2 days, 1 week'}
                        value={formData.duration}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-md-6 mt-3 mt-md-0">
                      <label htmlFor="severity" className="form-label fw-bold">{t.symptom_checker?.severity || 'Severity (Optional)'}</label>
                      <select
                        className="form-select"
                        id="severity"
                        name="severity"
                        value={formData.severity}
                        onChange={handleChange}
                      >
                        <option value="">{t.symptom_checker?.select_severity || 'Select Severity'}</option>
                        <option value="Mild">{t.symptom_checker?.mild || 'Mild'}</option>
                        <option value="Moderate">{t.symptom_checker?.moderate || 'Moderate'}</option>
                        <option value="Severe">{t.symptom_checker?.severe || 'Severe'}</option>
                      </select>
                    </div>
                  </div>

                  <div className="alert alert-info border-0 shadow-none py-3 px-4 rounded-3 d-flex align-items-center mb-4">
                    <i className="bi bi-info-circle-fill fs-4 me-3"></i>
                    <div className="small">
                      <strong>{t.symptom_checker?.disclaimer_title || 'Disclaimer:'}</strong> {t.symptom_checker?.disclaimer_text || 'This is an AI-powered tool, not a professional medical diagnosis. In case of an emergency, please visit the nearest hospital immediately.'}
                    </div>
                  </div>

                  <div className="d-grid">
                    <button type="submit" className="btn btn-primary btn-lg rounded-pill py-3 fw-bold" disabled={loading}>
                      <i className="bi bi-magic me-2"></i>{t.symptom_checker?.analyze_button || 'Analyze Symptoms'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="animate__animated animate__fadeIn">
                  <div className="mb-4">
                    <h5 className="text-muted small text-uppercase fw-bold mb-2">{t.symptom_checker?.patient_input || "Patient's Input"}</h5>
                    <div className="p-3 bg-light rounded-3 font-italic text-secondary small">
                      "{formData.symptoms}"
                    </div>
                  </div>

                  <div className="row g-3">
                    <div className="col-md-6">
                      <div className="card h-100 border-0 shadow-sm rounded-4 p-3 bg-white">
                        <div className="d-flex align-items-center mb-3">
                          <div className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center me-2" style={{ width: '32px', height: '32px' }}>
                            <i className="bi bi-activity"></i>
                          </div>
                          <h6 className="fw-bold mb-0">{t.symptom_checker?.possible_conditions || 'Possible Conditions'}</h6>
                        </div>
                        <ul className="list-unstyled mb-0">
                          {result.conditions && result.conditions.map((cond, idx) => (
                            <li key={idx} className="mb-2 p-2 rounded-3 bg-light-subtle">
                              <i className="bi bi-check2-circle me-2 text-primary"></i>{cond}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="col-md-6">
                      <div className={`card h-100 border-0 shadow-sm rounded-4 p-3 ${
                        result.urgency === 'High' ? 'bg-danger-subtle text-danger' : 
                        result.urgency === 'Medium' ? 'bg-warning-subtle text-warning-emphasis' : 
                        'bg-success-subtle text-success'
                      }`}>
                        <div className="d-flex align-items-center mb-3">
                          <div className={`rounded-circle d-flex align-items-center justify-content-center me-2 text-white shadow-sm ${
                            result.urgency === 'High' ? 'bg-danger' : 
                            result.urgency === 'Medium' ? 'bg-warning' : 
                            'bg-success'
                          }`} style={{ width: '32px', height: '32px' }}>
                            <i className="bi bi-exclamation-triangle"></i>
                          </div>
                          <h6 className="fw-bold mb-0">{t.symptom_checker?.urgency_level || 'Urgency Level'}</h6>
                        </div>
                        <h4 className="fw-bold mb-1">{result.urgency}</h4>
                        <p className="small mb-0 opacity-75">{result.urgency_note}</p>
                      </div>
                    </div>

                    <div className="col-12 mt-4">
                      <div className="card border-0 shadow-sm rounded-4 p-4 bg-light">
                        <h6 className="fw-bold mb-3 d-flex align-items-center">
                          <i className="bi bi-lightbulb-fill text-warning me-2"></i>
                          {t.symptom_checker?.recommendations || 'Recommendations'}
                        </h6>
                        <p className="mb-0 text-secondary" style={{ whiteSpace: 'pre-wrap' }}>{result.recommendations}</p>
                      </div>
                    </div>

                    <div className="col-12 mt-4 d-flex gap-2">
                      <button onClick={handleReset} className="btn btn-outline-secondary rounded-pill px-4">
                        <i className="bi bi-arrow-left me-2"></i>{t.symptom_checker?.back_button || 'Start Over'}
                      </button>
                      <Link to="/hospitals" className="btn btn-primary rounded-pill px-4 flex-grow-1">
                        <i className="bi bi-hospital me-2"></i>{t.symptom_checker?.find_hospital || 'Find Nearby Hospitals'}
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SymptomChecker;
