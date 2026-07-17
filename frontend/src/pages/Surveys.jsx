import React, { useState, useEffect } from 'react';
import Card from '../components/UI/Card';
import Button from '../components/UI/Button';
import { Input, FormGroup } from '../components/UI/FormControls';
import { 
  ClipboardIcon, 
  DownloadIcon, 
  CheckIcon, 
  AlertCircleIcon, 
  CheckCircleIcon, 
  RefreshCwIcon,
  ClockIcon,
  UsersIcon,
  SendIcon,
  XIcon
} from '../components/UI/Icons';
import api from '../services/api';

export default function Surveys() {
  const [activeSubTab, setActiveSubTab] = useState('list'); // 'list' or 'create'
  const [surveys, setSurveys] = useState([]);
  const [departments, setDepartments] = useState([]);
  
  // Create Form State
  const [surveyName, setSurveyName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedDepts, setSelectedDepts] = useState([]);
  const [previewQuestions, setPreviewQuestions] = useState([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  
  // Custom Questions State
  const [customQuestions, setCustomQuestions] = useState([]);

  const handleAddCustomQuestion = () => {
    setCustomQuestions(prev => [
      ...prev,
      { text: '', type: 'rating', category: 'Other' }
    ]);
  };

  const handleRemoveCustomQuestion = (index) => {
    setCustomQuestions(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpdateCustomQuestion = (index, key, value) => {
    setCustomQuestions(prev => 
      prev.map((cq, i) => i === index ? { ...cq, [key]: value } : cq)
    );
  };

  // Detail Modal / Drawer State
  const [selectedSurveyDetails, setSelectedSurveyDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [detailsActiveTab, setDetailsActiveTab] = useState('stats'); // 'stats', 'responses', 'tokens'
  
  // Action States
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState({});
  const [statusMessage, setStatusMessage] = useState(null);

  // Fetch initial configuration on mount
  useEffect(() => {
    fetchSurveys();
    fetchDepartments();
    
    // Set default dates
    const today = new Date();
    const nextWeek = new Date();
    nextWeek.setDate(today.getDate() + 7);
    
    setStartDate(today.toISOString().split('T')[0]);
    setEndDate(nextWeek.toISOString().split('T')[0]);
  }, []);

  // Update question preview whenever targeted departments change
  useEffect(() => {
    const fetchQuestionPreview = async () => {
      if (selectedDepts.length === 0) {
        setPreviewQuestions([]);
        return;
      }
      setPreviewLoading(true);
      try {
        const response = await api.post('/surveys/preview-questions', {
          target_departments: selectedDepts
        });
        setPreviewQuestions(response.data);
      } catch (error) {
        console.error("Error previewing questions:", error);
      } finally {
        setPreviewLoading(false);
      }
    };

    fetchQuestionPreview();
  }, [selectedDepts]);

  const fetchSurveys = async () => {
    setLoading(true);
    try {
      const response = await api.get('/surveys');
      setSurveys(response.data);
    } catch (error) {
      console.error("Failed to load surveys:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      const response = await api.get('/surveys/departments');
      setDepartments(response.data);
    } catch (error) {
      console.error("Failed to load departments:", error);
    }
  };

  const handleDeptToggle = (deptId) => {
    setSelectedDepts(prev => 
      prev.includes(deptId) 
        ? prev.filter(id => id !== deptId) 
        : [...prev, deptId]
    );
  };

  const handleCreateSurvey = async (e) => {
    e.preventDefault();
    if (selectedDepts.length === 0) {
      setStatusMessage({
        type: 'error',
        text: 'Please select at least one target department.'
      });
      return;
    }

    // Custom questions validation
    if (customQuestions.length > 0) {
      const texts = new Set();
      for (let i = 0; i < customQuestions.length; i++) {
        const cq = customQuestions[i];
        const text = cq.text.trim();
        if (!text) {
          setStatusMessage({
            type: 'error',
            text: `Custom question #${i + 1} cannot be empty.`
          });
          return;
        }
        if (text.length < 10 || text.length > 300) {
          setStatusMessage({
            type: 'error',
            text: `Custom question #${i + 1} text must be between 10 and 300 characters.`
          });
          return;
        }
        if (texts.has(text.toLowerCase())) {
          setStatusMessage({
            type: 'error',
            text: `Duplicate custom question text found: "${text}"`
          });
          return;
        }
        texts.add(text.toLowerCase());
      }
    }

    setLoading(true);
    setStatusMessage(null);
    try {
      await api.post('/surveys/create', {
        name: surveyName,
        target_departments: selectedDepts,
        start_date: startDate,
        end_date: endDate,
        is_anonymous: true,
        custom_questions: customQuestions.map(q => ({
          question_text: q.text,
          question_type: q.type,
          category: q.category
        }))
      });
      
      setStatusMessage({
        type: 'success',
        text: 'Employee Engagement Survey draft generated successfully!'
      });
      
      // Reset form
      setSurveyName('');
      setSelectedDepts([]);
      setCustomQuestions([]);
      setActiveSubTab('list');
      fetchSurveys();
    } catch (error) {
      console.error("Failed to create survey:", error);
      setStatusMessage({
        type: 'error',
        text: error.response?.data?.detail || 'An error occurred while creating the survey.'
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePublishSurvey = async (surveyId) => {
    setActionLoading(prev => ({ ...prev, [surveyId]: true }));
    setStatusMessage(null);
    try {
      const response = await api.post(`/surveys/${surveyId}/publish`);
      const { message, success_count, failed_count } = response.data;
      
      setStatusMessage({
        type: 'success',
        text: `${message} sent ${success_count} emails successfully (${failed_count} failed).`
      });
      
      fetchSurveys();
    } catch (error) {
      console.error("Failed to publish survey:", error);
      setStatusMessage({
        type: 'error',
        text: error.response?.data?.detail || 'Failed to dispatch surveys to targeted group.'
      });
    } finally {
      setActionLoading(prev => ({ ...prev, [surveyId]: false }));
    }
  };

  const handleViewDetails = async (surveyId) => {
    setLoadingDetails(true);
    setDetailsActiveTab('stats');
    setShowDetailsModal(true);
    try {
      const response = await api.get(`/surveys/${surveyId}/details`);
      setSelectedSurveyDetails(response.data);
    } catch (error) {
      console.error("Failed to fetch survey details:", error);
      alert("Failed to load details for this survey.");
      setShowDetailsModal(false);
    } finally {
      setLoadingDetails(false);
    }
  };

  const getDeptNames = (deptIdsStr) => {
    if (!deptIdsStr) return '';
    const ids = deptIdsStr.split(',').map(Number);
    return ids.map(id => {
      const dept = departments.find(d => d.id === id);
      return dept ? dept.name : `Dept ${id}`;
    }).join(', ');
  };

  const getStatusBadgeClass = (status, endDateStr) => {
    const today = new Date().toISOString().split('T')[0];
    if (status === 'draft') return 'badge badge-warning';
    if (status === 'published') {
      if (today > endDateStr) return 'badge badge-danger'; // Expired
      return 'badge badge-success'; // Active
    }
    return 'badge badge-secondary';
  };

  const getStatusText = (status, endDateStr) => {
    const today = new Date().toISOString().split('T')[0];
    if (status === 'draft') return 'Draft';
    if (status === 'published') {
      if (today > endDateStr) return 'Expired/Closed';
      return 'Active';
    }
    return status;
  };

  return (
    <div className="space-y-6">
      {statusMessage && (
        <div className={`alert alert-${statusMessage.type === 'success' ? 'success' : 'error'}`}>
          {statusMessage.type === 'success' ? <CheckCircleIcon size={18} /> : <AlertCircleIcon size={18} />}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Tab Selectors */}
      <div className="tab-container" style={{ display: 'flex', gap: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
        <button
          onClick={() => setActiveSubTab('list')}
          className={`btn ${activeSubTab === 'list' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <ClipboardIcon size={16} />
          <span>Engagement Surveys</span>
        </button>
        <button
          onClick={() => setActiveSubTab('create')}
          className={`btn ${activeSubTab === 'create' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <SendIcon size={16} />
          <span>Create Engagement Survey</span>
        </button>
        <button 
          onClick={fetchSurveys} 
          className="btn btn-secondary" 
          style={{ marginLeft: 'auto', padding: '10px' }}
          title="Refresh List"
          disabled={loading}
        >
          <RefreshCwIcon size={16} className={loading ? 'spinner' : ''} />
        </button>
      </div>

      {activeSubTab === 'list' ? (
        <Card title="Employee Engagement Survey Administration" icon={<ClipboardIcon size={18} />}>
          {loading && surveys.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <svg className="spinner" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="3" style={{ width: '32px', height: '32px', margin: '0 auto 12px auto' }}>
                <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" />
                <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <p>Fetching engagement surveys...</p>
            </div>
          ) : surveys.length === 0 ? (
            <div style={{ padding: '60px 40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <ClipboardIcon size={48} style={{ margin: '0 auto 16px auto', color: 'var(--text-muted)' }} />
              <h3 style={{ marginBottom: '8px' }}>No engagement surveys created yet</h3>
              <p style={{ maxWidth: '400px', margin: '0 auto 16px auto', fontSize: '0.9rem' }}>
                Get started by creating a standardized survey template, selecting target audiences, and generating single-use secure survey keys.
              </p>
              <Button onClick={() => setActiveSubTab('create')} variant="primary">Create Engagement Survey</Button>
            </div>
          ) : (
            <div className="table-responsive" style={{ overflowX: 'auto' }}>
              <table className="table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                    <th style={{ padding: '12px' }}>Engagement Survey Name</th>
                    <th style={{ padding: '12px' }}>Target Group(s)</th>
                    <th style={{ padding: '12px' }}>Survey Period</th>
                    <th style={{ padding: '12px' }}>Status</th>
                    <th style={{ padding: '12px', textAlign: 'center' }}>Responses</th>
                    <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {surveys.map((survey) => {
                    const depts = getDeptNames(survey.target_departments);
                    const isDraft = survey.status === 'draft';
                    const isActionLoading = actionLoading[survey.id];

                    return (
                      <tr key={survey.id} style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.9rem' }}>
                        <td style={{ padding: '12px', fontWeight: 600 }}>{survey.name}</td>
                        <td style={{ padding: '12px', color: 'var(--text-secondary)', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={depts}>
                          {depts || 'None'}
                        </td>
                        <td style={{ padding: '12px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          <div>Start: {survey.start_date}</div>
                          <div>End: {survey.end_date}</div>
                        </td>
                        <td style={{ padding: '12px' }}>
                          <span className={getStatusBadgeClass(survey.status, survey.end_date)}>
                            {getStatusText(survey.status, survey.end_date)}
                          </span>
                        </td>
                        <td style={{ padding: '12px', textAlign: 'center' }}>
                          {isDraft ? (
                            <span style={{ color: 'var(--text-muted)' }}>-</span>
                          ) : (
                            <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center' }}>
                              <strong>{survey.response_count} / {survey.total_sent}</strong>
                              <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                                {survey.total_sent > 0 ? `${Math.round((survey.response_count / survey.total_sent) * 100)}%` : '0%'}
                              </span>
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '12px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '8px', justifyContent: 'flex-end' }}>
                            {isDraft && (
                              <Button
                                onClick={() => handlePublishSurvey(survey.id)}
                                variant="primary"
                                loading={isActionLoading}
                                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                              >
                                Publish & Send
                              </Button>
                            )}
                            
                            {!isDraft && (
                              <>
                                <button
                                  onClick={() => handleViewDetails(survey.id)}
                                  className="btn btn-secondary"
                                  style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                                >
                                  View Results
                                </button>
                                
                                <a
                                  href={`http://127.0.0.1:8000/surveys/export/csv/${survey.id}`}
                                  download
                                  className="btn btn-secondary"
                                  style={{ padding: '6px 8px', display: 'flex', alignItems: 'center', title: 'Export CSV' }}
                                >
                                  <DownloadIcon size={14} />
                                  <span style={{ fontSize: '0.75rem', marginLeft: '4px' }}>CSV</span>
                                </a>

                                <a
                                  href={`http://127.0.0.1:8000/surveys/export/excel/${survey.id}`}
                                  download
                                  className="btn btn-secondary"
                                  style={{ padding: '6px 8px', display: 'flex', alignItems: 'center', title: 'Export Excel' }}
                                >
                                  <DownloadIcon size={14} />
                                  <span style={{ fontSize: '0.75rem', marginLeft: '4px' }}>XLSX</span>
                                </a>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : (
        <div className="grid-2">
          {/* Create survey form card */}
          <Card title="Employee Engagement Survey Design & targeting" icon={<SendIcon size={18} />}>
            <form onSubmit={handleCreateSurvey} className="form-grid">
              <FormGroup label="Engagement Survey Name" id="survey-name">
                <input
                  id="survey-name"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Annual Engagement Survey 2026"
                  value={surveyName}
                  onChange={(e) => setSurveyName(e.target.value)}
                  required
                />
              </FormGroup>

              <div className="grid-2" style={{ gap: '16px' }}>
                <FormGroup label="Start Date" id="survey-start">
                  <input
                    id="survey-start"
                    type="date"
                    className="form-control"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                  />
                </FormGroup>

                <FormGroup label="End Date" id="survey-end">
                  <input
                    id="survey-end"
                    type="date"
                    className="form-control"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                  />
                </FormGroup>
              </div>

              {/* Target Departments checklist */}
              <FormGroup label="Target Departments (Select at least one)" id="target-departments">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '10px', marginTop: '6px' }}>
                  {departments.map((dept) => {
                    const isChecked = selectedDepts.includes(dept.id);
                    return (
                      <label 
                        key={dept.id} 
                        style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '10px', 
                          padding: '10px 14px', 
                          borderRadius: 'var(--radius-sm)', 
                          border: isChecked ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                          backgroundColor: isChecked ? 'var(--primary-light)' : 'transparent',
                          cursor: 'pointer',
                          transition: 'var(--transition-fast)'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleDeptToggle(dept.id)}
                          style={{ accentColor: 'var(--primary)' }}
                        />
                        <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-primary)' }}>{dept.name}</span>
                      </label>
                    );
                  })}
                </div>
              </FormGroup>

              {/* Custom Questions Section */}
              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px', marginTop: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Custom Questions</h3>
                  <Button 
                    type="button" 
                    onClick={handleAddCustomQuestion} 
                    variant="secondary" 
                    style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                  >
                    + Add Question
                  </Button>
                </div>

                {customQuestions.length === 0 ? (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontStyle: 'italic', marginBottom: '16px' }}>
                    No custom questions added yet. HR custom questions will be sent together with generated ones.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
                    {customQuestions.map((cq, idx) => (
                      <div 
                        key={idx} 
                        style={{ 
                          padding: '16px', 
                          borderRadius: 'var(--radius-sm)', 
                          border: '1px solid var(--border-color)',
                          backgroundColor: '#f8fafc',
                          position: 'relative'
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomQuestion(idx)}
                          style={{
                            position: 'absolute',
                            top: '12px',
                            right: '12px',
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: 'var(--danger)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '4px'
                          }}
                          title="Remove Question"
                        >
                          <XIcon size={16} />
                        </button>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          <FormGroup label={`Custom Question #${idx + 1}`} id={`cq-text-${idx}`} style={{ marginBottom: 0 }}>
                            <input
                              id={`cq-text-${idx}`}
                              type="text"
                              required
                              className="form-control"
                              placeholder="e.g. How satisfied are you with your career growth path? (min 10 chars)"
                              value={cq.text}
                              onChange={(e) => handleUpdateCustomQuestion(idx, 'text', e.target.value)}
                            />
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2px', fontSize: '0.7rem' }}>
                              <span style={{ color: cq.text.length >= 10 && cq.text.length <= 300 ? 'var(--success)' : 'var(--text-muted)' }}>
                                {cq.text.length} / 300 characters (min 10)
                              </span>
                            </div>
                          </FormGroup>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                            <FormGroup label="Type" id={`cq-type-${idx}`} style={{ marginBottom: 0 }}>
                              <select
                                id={`cq-type-${idx}`}
                                className="form-control"
                                value={cq.type}
                                onChange={(e) => handleUpdateCustomQuestion(idx, 'type', e.target.value)}
                              >
                                <option value="rating">Rating (1-5)</option>
                                <option value="text">Text Response</option>
                              </select>
                            </FormGroup>

                            <FormGroup label="Category" id={`cq-category-${idx}`} style={{ marginBottom: 0 }}>
                              <select
                                id={`cq-category-${idx}`}
                                className="form-control"
                                value={cq.category}
                                onChange={(e) => handleUpdateCustomQuestion(idx, 'category', e.target.value)}
                              >
                                <option value="Other">Other</option>
                                <option value="General">General</option>
                                <option value="Culture">Culture</option>
                                <option value="Leadership">Leadership</option>
                                <option value="Communication">Communication</option>
                                <option value="Growth">Growth</option>
                                <option value="Recognition">Recognition</option>
                                <option value="Wellbeing">Wellbeing</option>
                              </select>
                            </FormGroup>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ marginTop: '16px' }}>
                <Button
                  type="submit"
                  disabled={loading || selectedDepts.length === 0}
                  loading={loading}
                >
                  Save as Draft
                </Button>
              </div>
            </form>
          </Card>

          {/* Real-time survey question preview */}
          <Card title="Live Questions Generator Preview" icon={<ClipboardIcon size={18} />}>
            {previewLoading ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: '30px', color: 'var(--text-secondary)' }}>
                <svg className="spinner" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="3" style={{ width: '28px', height: '28px', marginBottom: '8px' }}>
                  <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" />
                  <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <p>Generating questions preview...</p>
              </div>
            ) : previewQuestions.length === 0 && customQuestions.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)' }}>
                <ClipboardIcon size={32} style={{ color: 'var(--text-muted)', marginBottom: '12px' }} />
                <p style={{ fontSize: '0.85rem' }}>Select target departments or click "+ Add Question" to compile and preview survey questions.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '450px', overflowY: 'auto', paddingRight: '8px' }}>
                {previewQuestions.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-color)', paddingBottom: '6px' }}>
                      <span style={{ fontWeight: 600 }}>Generated Recommended Questions:</span>
                      <strong>{previewQuestions.length} Questions</strong>
                    </div>
                    {previewQuestions.map((q, idx) => (
                      <div 
                        key={q.id} 
                        style={{ 
                          padding: '10px 14px', 
                          borderRadius: 'var(--radius-sm)', 
                          backgroundColor: 'white', 
                          border: '1px solid var(--border-color)',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '12px'
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '20px', height: '20px', borderRadius: '50%', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', fontSize: '0.75rem', fontWeight: 'bold' }}>
                          {idx + 1}
                        </span>
                        <div style={{ flex: 1 }}>
                          <p style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-primary)', margin: 0 }}>{q.question_text}</p>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'inline-block', marginTop: '2px' }}>
                            Type: {q.question_type === 'rating' ? 'Rating scale (1-5)' : 'Open Text Area'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {customQuestions.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', borderTop: previewQuestions.length > 0 ? '1px dashed var(--border-color)' : 'none', paddingTop: previewQuestions.length > 0 ? '14px' : '0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-color)', paddingBottom: '6px' }}>
                      <span style={{ fontWeight: 600, color: 'var(--primary)' }}>HR Custom Questions:</span>
                      <strong>{customQuestions.length} Questions</strong>
                    </div>
                    {customQuestions.map((q, idx) => (
                      <div 
                        key={idx} 
                        style={{ 
                          padding: '10px 14px', 
                          borderRadius: 'var(--radius-sm)', 
                          backgroundColor: 'var(--primary-light)', 
                          border: '1px solid rgba(79, 70, 229, 0.15)',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '12px'
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '20px', height: '20px', borderRadius: '50%', backgroundColor: 'var(--primary)', color: 'white', fontSize: '0.75rem', fontWeight: 'bold' }}>
                          C{idx + 1}
                        </span>
                        <div style={{ flex: 1 }}>
                          <p style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-primary)', margin: 0 }}>
                            {q.text || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>[Empty question text]</span>}
                          </p>
                          <div style={{ display: 'flex', gap: '8px', fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                            <span>Type: {q.type === 'rating' ? 'Rating scale (1-5)' : 'Open Text Area'}</span>
                            <span>•</span>
                            <span>Category: {q.category}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Details drawer/modal */}
      {showDetailsModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.5)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          justifyContent: 'flex-end',
          zIndex: 1000,
          transition: 'all 0.3s ease'
        }}>
          {/* Modal content container */}
          <div style={{
            width: '100%',
            maxWidth: '680px',
            backgroundColor: 'var(--bg-app)',
            height: '100%',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            flexDirection: 'column',
            animation: 'slideInRight 0.25s ease-out'
          }}>
            {/* Modal Header */}
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'white' }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                  {loadingDetails ? "Fetching Survey Results..." : selectedSurveyDetails?.survey?.name}
                </h2>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {!loadingDetails && `Survey ID: ${selectedSurveyDetails?.survey?.id} | Target: ${getDeptNames(selectedSurveyDetails?.survey?.target_departments)}`}
                </span>
              </div>
              <button 
                onClick={() => {
                  setShowDetailsModal(false);
                  setSelectedSurveyDetails(null);
                }} 
                className="btn btn-secondary" 
                style={{ padding: '6px 12px' }}
              >
                Close
              </button>
            </div>

            {/* Modal Body */}
            {loadingDetails ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
                <svg className="spinner" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="3" style={{ width: '40px', height: '40px', marginBottom: '16px' }}>
                  <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" />
                  <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <p>Loading Survey Submissions...</p>
              </div>
            ) : selectedSurveyDetails ? (
              <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
                
                {/* Details sub-navigation */}
                <div style={{ display: 'flex', gap: '4px', borderBottom: '1px solid var(--border-color)', backgroundColor: 'white', padding: '0 24px' }}>
                  {[
                    { id: 'stats', label: 'Aggregation Scores' },
                    { id: 'responses', label: 'Anonymized Responses' },
                    { id: 'tokens', label: 'Developer Token Simulator' }
                  ].map((subtab) => (
                    <button
                      key={subtab.id}
                      onClick={() => setDetailsActiveTab(subtab.id)}
                      style={{
                        padding: '14px 16px',
                        border: 'none',
                        background: 'none',
                        borderBottom: detailsActiveTab === subtab.id ? '2px solid var(--primary)' : '2px solid transparent',
                        color: detailsActiveTab === subtab.id ? 'var(--primary)' : 'var(--text-secondary)',
                        fontWeight: detailsActiveTab === subtab.id ? 600 : 500,
                        cursor: 'pointer',
                        fontSize: '0.85rem'
                      }}
                    >
                      {subtab.label}
                    </button>
                  ))}
                </div>

                {/* Subtab contents */}
                <div style={{ padding: '24px', flex: 1 }}>
                  
                  {/* TAB 1: AGGREGATE STATS */}
                  {detailsActiveTab === 'stats' && (
                    <div className="space-y-6">
                      <div className="grid-2" style={{ gap: '16px' }}>
                        <div style={{ padding: '16px', borderRadius: 'var(--radius-md)', backgroundColor: 'white', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                          <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--primary)' }}>
                            {selectedSurveyDetails.stats.overall_average !== null 
                              ? Number(selectedSurveyDetails.stats.overall_average).toFixed(2) 
                              : 'N/A'
                            }
                          </span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Overall Score Average</span>
                        </div>
                        
                        <div style={{ padding: '16px', borderRadius: 'var(--radius-md)', backgroundColor: 'white', border: '1px solid var(--border-color)' }}>
                          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', display: 'block', mb: '8px' }}>Response by Department:</span>
                          {Object.keys(selectedSurveyDetails.stats.department_distribution).length === 0 ? (
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>No responses yet.</span>
                          ) : (
                            <div className="space-y-2" style={{ marginTop: '8px' }}>
                              {Object.entries(selectedSurveyDetails.stats.department_distribution).map(([dept, count]) => (
                                <div key={dept} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                                  <span style={{ color: 'var(--text-secondary)' }}>{dept}</span>
                                  <strong>{count} responses</strong>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Question averages details */}
                      <div className="space-y-6">
                        {/* Section 1: Generated Recommended Questions */}
                        <div className="space-y-4">
                          <h4 style={{ fontSize: '0.9rem', fontWeight: 700, margin: '16px 0 8px 0' }}>Generated Questions Breakdown</h4>
                          {selectedSurveyDetails.question_stats.filter(q => !q.is_custom).length === 0 ? (
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>No generated questions inside this survey.</p>
                          ) : (
                            selectedSurveyDetails.question_stats.filter(q => !q.is_custom).map((q, idx) => {
                              const isRating = q.question_type === 'rating';
                              return (
                                <div key={q.question_id} style={{ padding: '16px', borderRadius: 'var(--radius-sm)', backgroundColor: 'white', border: '1px solid var(--border-color)' }}>
                                  <div style={{ display: 'flex', justify: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                      <span style={{ fontWeight: 'bold', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{idx + 1}.</span>
                                      <p style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>{q.question_text}</p>
                                    </div>
                                    {isRating && (
                                      <span style={{ 
                                        padding: '4px 8px', 
                                        borderRadius: '12px', 
                                        backgroundColor: q.average_rating ? 'var(--primary-light)' : 'var(--bg-app)', 
                                        color: q.average_rating ? 'var(--primary)' : 'var(--text-muted)',
                                        fontSize: '0.75rem', 
                                        fontWeight: 'bold',
                                        whiteSpace: 'nowrap'
                                      }}>
                                        Avg: {q.average_rating ? q.average_rating.toFixed(2) : 'N/A'}
                                      </span>
                                    )}
                                  </div>

                                  {isRating ? (
                                    <div style={{ marginTop: '12px' }}>
                                      <div style={{ display: 'flex', gap: '4px', height: '24px', alignItems: 'flex-end' }}>
                                        {[1, 2, 3, 4, 5].map(score => {
                                          const count = q.rating_distribution[score] || 0;
                                          const pct = q.total_responses > 0 ? (count / q.total_responses) * 100 : 0;
                                          return (
                                            <div key={score} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }} title={`${count} ratings`}>
                                              <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--border-color)', borderRadius: '4px', overflow: 'hidden', display: 'flex', alignItems: 'flex-end' }}>
                                                <div style={{ width: '100%', height: `${pct}%`, backgroundColor: 'var(--primary)', borderRadius: '4px' }} />
                                              </div>
                                              <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '2px' }}>★{score}</span>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  ) : (
                                    <div style={{ marginTop: '10px' }}>
                                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', mb: '4px' }}>Comments Collected ({q.text_responses.length}):</span>
                                      {q.text_responses.length === 0 ? (
                                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No comments submitted yet.</span>
                                      ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '160px', overflowY: 'auto', marginTop: '6px' }}>
                                          {q.text_responses.map((comment, cidx) => (
                                            <div key={cidx} style={{ padding: '8px 12px', backgroundColor: 'var(--bg-app)', borderLeft: '3px solid var(--primary)', borderRadius: '0 4px 4px 0', fontSize: '0.8rem', color: 'var(--text-primary)' }}>
                                              "{comment}"
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>

                        {/* Section 2: Custom Questions */}
                        <div className="space-y-4" style={{ borderTop: '1px dashed var(--border-color)', paddingTop: '16px' }}>
                          <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--primary)' }}>HR Custom Questions Breakdown</h4>
                          {selectedSurveyDetails.question_stats.filter(q => q.is_custom).length === 0 ? (
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>No custom questions inside this survey.</p>
                          ) : (
                            selectedSurveyDetails.question_stats.filter(q => q.is_custom).map((q, idx) => {
                              const isRating = q.question_type === 'rating';
                              return (
                                <div key={q.question_id} style={{ padding: '16px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--primary-light)', border: '1px solid rgba(79, 70, 229, 0.15)' }}>
                                  <div style={{ display: 'flex', justify: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                      <span style={{ fontWeight: 'bold', fontSize: '0.85rem', color: 'var(--primary)' }}>C{idx + 1}.</span>
                                      <div>
                                        <p style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>{q.question_text}</p>
                                        <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Category: {q.category || "Other"}</span>
                                      </div>
                                    </div>
                                    {isRating && (
                                      <span style={{ 
                                        padding: '4px 8px', 
                                        borderRadius: '12px', 
                                        backgroundColor: 'var(--primary)', 
                                        color: 'white',
                                        fontSize: '0.75rem', 
                                        fontWeight: 'bold',
                                        whiteSpace: 'nowrap'
                                      }}>
                                        Avg: {q.average_rating ? q.average_rating.toFixed(2) : 'N/A'}
                                      </span>
                                    )}
                                  </div>

                                  {isRating ? (
                                    <div style={{ marginTop: '12px' }}>
                                      <div style={{ display: 'flex', gap: '4px', height: '24px', alignItems: 'flex-end' }}>
                                        {[1, 2, 3, 4, 5].map(score => {
                                          const count = q.rating_distribution[score] || 0;
                                          const pct = q.total_responses > 0 ? (count / q.total_responses) * 100 : 0;
                                          return (
                                            <div key={score} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }} title={`${count} ratings`}>
                                              <div style={{ width: '100%', height: '8px', backgroundColor: 'rgba(255, 255, 255, 0.5)', borderRadius: '4px', overflow: 'hidden', display: 'flex', alignItems: 'flex-end' }}>
                                                <div style={{ width: '100%', height: `${pct}%`, backgroundColor: 'var(--primary)', borderRadius: '4px' }} />
                                              </div>
                                              <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '2px' }}>★{score}</span>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  ) : (
                                    <div style={{ marginTop: '10px' }}>
                                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', mb: '4px' }}>Comments Collected ({q.text_responses.length}):</span>
                                      {q.text_responses.length === 0 ? (
                                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No comments submitted yet.</span>
                                      ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '160px', overflowY: 'auto', marginTop: '6px' }}>
                                          {q.text_responses.map((comment, cidx) => (
                                            <div key={cidx} style={{ padding: '8px 12px', backgroundColor: 'white', borderLeft: '3px solid var(--primary)', borderRadius: '0 4px 4px 0', fontSize: '0.8rem', color: 'var(--text-primary)' }}>
                                              "{comment}"
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: INDIVIDUAL ANONYMIZED SUBMISSIONS */}
                  {detailsActiveTab === 'responses' && (
                    <div className="space-y-4">
                      {selectedSurveyDetails.responses.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                          <p>No response submissions recorded for this survey yet.</p>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                          {selectedSurveyDetails.responses.map((resp, idx) => (
                            <div key={resp.id} style={{ padding: '16px', borderRadius: 'var(--radius-md)', backgroundColor: 'white', border: '1px solid var(--border-color)' }}>
                              <div style={{ display: 'flex', justify: 'space-between', borderBottom: '1px solid var(--border-color)', pb: '8px', mb: '12px' }}>
                                <div>
                                  <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>Response Record #{resp.id}</strong>
                                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginLeft: '12px' }}>
                                    Target: {resp.department_name} ({resp.role_name || 'Generic Role'})
                                  </span>
                                </div>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                  Submitted: {new Date(resp.submitted_at).toLocaleString()}
                                </span>
                              </div>
                              
                              {/* Answers */}
                              <div className="space-y-2">
                                {resp.answers.map((ans, aidx) => (
                                  <div key={ans.question_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', fontSize: '0.8rem' }}>
                                    <span style={{ color: 'var(--text-secondary)', flex: 1, paddingRight: '12px' }}>
                                      {aidx + 1}. {ans.question_text}
                                    </span>
                                    {ans.answer_rating !== null ? (
                                      <strong style={{ color: 'var(--primary)' }}>★ {ans.answer_rating}</strong>
                                    ) : ans.answer_text ? (
                                      <div style={{ maxWidth: '280px', color: 'var(--text-primary)', fontStyle: 'italic', wordBreak: 'break-word', textAlign: 'right' }}>
                                        "{ans.answer_text}"
                                      </div>
                                    ) : (
                                      <span style={{ color: 'var(--text-muted)' }}>No comment</span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 3: DEVELOPER TOKEN SIMULATOR */}
                  {detailsActiveTab === 'tokens' && (
                    <div className="space-y-4">
                      <div className="alert alert-success" style={{ fontSize: '0.8rem', display: 'flex', gap: '8px' }}>
                        <CheckCircleIcon size={20} />
                        <div>
                          <strong>Developer Sandbox Mode:</strong> Copy employee engagement survey links below to test the survey filling experience. 
                          This lets you complete responses and inspect results without needing real Gmail authorization!
                        </div>
                      </div>

                      {selectedSurveyDetails.tokens.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                          <p>No tokens generated for this survey. Ensure the survey has been published first.</p>
                        </div>
                      ) : (
                        <div className="table-responsive" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                          <table className="table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem' }}>
                            <thead>
                              <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                                <th style={{ padding: '8px' }}>Employee</th>
                                <th style={{ padding: '8px' }}>Email</th>
                                <th style={{ padding: '8px' }}>Status</th>
                                <th style={{ padding: '8px', textAlign: 'right' }}>Link Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {selectedSurveyDetails.tokens.map((t) => (
                                <tr key={t.token} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                  <td style={{ padding: '8px', fontWeight: 600 }}>{t.employee_name}</td>
                                  <td style={{ padding: '8px', color: 'var(--text-secondary)' }}>{t.employee_email}</td>
                                  <td style={{ padding: '8px' }}>
                                    <span style={{ 
                                      padding: '2px 6px', 
                                      borderRadius: '4px', 
                                      fontSize: '0.7rem',
                                      fontWeight: 'bold',
                                      backgroundColor: t.is_used ? 'var(--success-light)' : 'var(--warning-light)', 
                                      color: t.is_used ? 'var(--success-dark)' : 'var(--warning-dark)'
                                    }}>
                                      {t.is_used ? 'Submitted' : 'Pending'}
                                    </span>
                                  </td>
                                  <td style={{ padding: '8px', textAlign: 'right' }}>
                                    {t.is_used ? (
                                      <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Expired</span>
                                    ) : (
                                      <a
                                        href={`http://localhost:5173/?token=${t.token}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn btn-secondary"
                                        style={{ padding: '4px 8px', fontSize: '0.7rem', display: 'inline-block', border: '1px solid var(--primary)', color: 'var(--primary)' }}
                                      >
                                        Fill Survey ↗
                                      </a>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
