import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { MailIcon, CheckCircleIcon, AlertCircleIcon } from '../components/UI/Icons';

export default function SurveyFilling({ token }) {
  const [loading, setLoading] = useState(true);
  const [surveyDetails, setSurveyDetails] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [answers, setAnswers] = useState({}); // { [question_id]: rating_val or text_val }
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Fetch survey details on mount
  useEffect(() => {
    const fetchSurvey = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const response = await api.get(`/surveys/token/${token}/details`);
        setSurveyDetails(response.data);
        
        // Initialize answers state
        const initialAnswers = {};
        response.data.questions.forEach(q => {
          initialAnswers[q.id] = q.question_type === 'rating' ? null : '';
        });
        setAnswers(initialAnswers);
      } catch (error) {
        console.error("Error fetching survey details:", error);
        setErrorMsg(
          error.response?.data?.detail || 
          "Failed to load the survey. The link may be invalid, already used, or expired."
        );
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchSurvey();
    } else {
      setErrorMsg("No survey token provided in the URL.");
      setLoading(false);
    }
  }, [token]);

  // Handle rating selection
  const handleSelectRating = (questionId, value) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: value
    }));
  };

  // Handle text area changes
  const handleTextChange = (questionId, value) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: value
    }));
  };

  // Check overall progress
  const getProgressDetails = () => {
    if (!surveyDetails) return { answered: 0, total: 0, percent: 0 };
    const questions = surveyDetails.questions;
    const total = questions.length;
    let answered = 0;

    questions.forEach(q => {
      const val = answers[q.id];
      if (q.question_type === 'rating') {
        if (val !== null) answered++;
      } else {
        // text answers are optional or counted if not empty
        if (val && val.trim().length > 0) answered++;
      }
    });

    return {
      answered,
      total,
      percent: total > 0 ? Math.round((answered / total) * 100) : 0
    };
  };

  // Check validation
  const validateForm = () => {
    if (!surveyDetails) return false;
    // We require all rating questions to be answered. Text comments can be optional.
    return surveyDetails.questions.every(q => {
      if (q.question_type === 'rating') {
        return answers[q.id] !== null;
      }
      return true; // text is optional
    });
  };

  // Submit response
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      alert("Please answer all the rating questions before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        token: token,
        answers: Object.entries(answers).map(([qId, val]) => {
          const question = surveyDetails.questions.find(q => q.id === Number(qId));
          return {
            question_id: Number(qId),
            answer_rating: question?.question_type === 'rating' ? val : null,
            answer_text: question?.question_type === 'text' ? val : null
          };
        })
      };

      await api.post('/surveys/responses', payload);
      setSubmitted(true);
    } catch (error) {
      console.error("Error submitting survey:", error);
      alert(error.response?.data?.detail || "An error occurred while submitting your responses. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const progress = getProgressDetails();

  if (loading) {
    return (
      <div className="survey-fill-loading">
        <svg className="spinner" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="3">
          <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" />
          <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
        <p>Loading Survey Portal...</p>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="survey-fill-wrapper">
        <div className="survey-fill-card survey-error-card">
          <div className="survey-error-icon">
            <AlertCircleIcon size={48} className="text-danger" />
          </div>
          <h2>Access Denied</h2>
          <p>{errorMsg}</p>
          <div style={{ marginTop: '24px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              If you received this link in an email, make sure it matches the exact link sent to you.
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="survey-fill-wrapper">
        <div className="survey-fill-card survey-success-card">
          <div className="survey-success-icon">
            <CheckCircleIcon size={56} className="text-success" />
          </div>
          <h2>Thank You!</h2>
          <p>Your survey responses have been submitted successfully.</p>
          <div className="survey-anonymity-badge">
            🔒 Anonymous Submission Verified
          </div>
          <p className="survey-success-subtext">
            To preserve your identity, your email has been decoupled from this response. You may now close this tab.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="survey-fill-wrapper">
      <div className="survey-fill-card">
        {/* Brand header */}
        <div className="survey-fill-header">
          <div className="survey-brand">
            <MailIcon size={22} className="text-primary" />
            <span>MailFlow Survey</span>
          </div>
          <div className="survey-anonymity-badge-mini">
            🔒 Anonymous
          </div>
        </div>

        {/* Survey Intro */}
        <div className="survey-intro">
          <h1>{surveyDetails.survey_name}</h1>
          <p>
            Your feedback is extremely valuable to us. Please complete the short questions below. 
            All responses are processed <strong>anonymously</strong> and are used exclusively to improve the overall workplace experience.
          </p>
        </div>

        {/* Progress bar */}
        <div className="survey-progress-section">
          <div className="survey-progress-labels">
            <span>Progress</span>
            <span>{progress.answered} of {progress.total} answered ({progress.percent}%)</span>
          </div>
          <div className="survey-progress-bar-bg">
            <div 
              className="survey-progress-bar-fill" 
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </div>

        {/* Questions form */}
        <form onSubmit={handleSubmit} className="survey-form">
          {surveyDetails.questions.map((question, index) => {
            const isRating = question.question_type === 'rating';
            const value = answers[question.id];

            return (
              <div key={question.id} className="survey-question-block">
                <div className="survey-question-header">
                  <span className="survey-question-number">{index + 1}</span>
                  <p className="survey-question-text">{question.question_text}</p>
                  {isRating && <span className="survey-required-dot" title="Required">*</span>}
                </div>

                {isRating ? (
                  <div className="survey-rating-container">
                    <div className="survey-rating-row">
                      {[1, 2, 3, 4, 5].map((rating) => {
                        const isSelected = value === rating;
                        return (
                          <button
                            key={rating}
                            type="button"
                            onClick={() => handleSelectRating(question.id, rating)}
                            className={`survey-rating-button rating-${rating} ${isSelected ? 'selected' : ''}`}
                            title={`Rate ${rating} of 5`}
                          >
                            {rating}
                          </button>
                        );
                      })}
                    </div>
                    <div className="survey-rating-legend">
                      <span>Strongly Disagree</span>
                      <span>Neutral</span>
                      <span>Strongly Agree</span>
                    </div>
                  </div>
                ) : (
                  <div className="survey-text-container">
                    <textarea
                      className="form-control survey-textarea"
                      placeholder="Type your feedback here... (optional)"
                      value={value || ''}
                      onChange={(e) => handleTextChange(question.id, e.target.value)}
                      rows={4}
                    />
                  </div>
                )}
              </div>
            );
          })}

          {/* Form Actions */}
          <div className="survey-form-actions">
            <button
              type="submit"
              disabled={submitting || !validateForm()}
              className="btn btn-primary btn-lg btn-block"
              style={{ width: '100%', py: '14px', fontSize: '1rem', fontWeight: 600 }}
            >
              {submitting ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                  <svg className="spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" style={{ width: '20px', height: '20px' }}>
                    <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" />
                    <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Submitting Feedback...</span>
                </div>
              ) : (
                "Submit Anonymous Feedback"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
