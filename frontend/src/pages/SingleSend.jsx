import React, { useState } from 'react';
import Card from '../components/UI/Card';
import Button from '../components/UI/Button';
import { Input, Select } from '../components/UI/FormControls';
import { MailIcon, SendIcon, AlertCircleIcon, CheckCircleIcon } from '../components/UI/Icons';
import api from '../services/api';

export default function SingleSend({ templates, incrementEmailsSent }) {
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [reason, setReason] = useState('');
  
  // UI states
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [sendLoading, setSendLoading] = useState(false);
  
  const [statusMessage, setStatusMessage] = useState(null); // { type: 'success'|'error', text: '' }

  // Map templates to option fields
  const templateOptions = templates.map(t => ({
    value: t.id,
    label: t.name
  }));

  const handleGeneratePreview = async (e) => {
    e.preventDefault();
    if (!selectedTemplate || !recipientName || !reason) {
      setStatusMessage({
        type: 'error',
        text: 'Please select a template, recipient name, and state a reason for generating a preview.'
      });
      return;
    }

    setPreviewLoading(true);
    setStatusMessage(null);
    setPreview(null);

    try {
      const response = await api.post('/preview', {
        template_id: Number(selectedTemplate),
        recipient_name: recipientName,
        reason: reason
      });
      
      setPreview(response.data);
    } catch (error) {
      console.warn('Error generating preview from API, trying local fallback:', error);
      
      // Fallback local substitution logic
      const activeTemplate = templates.find(t => t.id === Number(selectedTemplate));
      if (activeTemplate) {
        const dateStr = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
        const companyName = "Apex Solutions Inc.";
        
        let subject = activeTemplate.subject || "";
        let body = activeTemplate.body_template || "";
        
        const replacements = {
          "{{recipient_name}}": recipientName,
          "{{reason}}": reason,
          "{{date}}": dateStr,
          "{{company_name}}": companyName
        };
        
        Object.entries(replacements).forEach(([key, val]) => {
          subject = subject.replaceAll(key, val);
          body = body.replaceAll(key, val);
        });
        
        setPreview({ subject, body });
        setStatusMessage({
          type: 'success',
          text: 'Generated preview using offline simulation (Local replacement).'
        });
      } else {
        setStatusMessage({
          type: 'error',
          text: error.response?.data?.detail || 'Failed to generate preview. Check your connection or template details.'
        });
      }
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSendEmail = async () => {
    if (!recipientEmail || !preview) {
      setStatusMessage({
        type: 'error',
        text: 'Recipient email and generated preview are required before sending.'
      });
      return;
    }

    // Email regex validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(recipientEmail)) {
      setStatusMessage({
        type: 'error',
        text: 'Please enter a valid recipient email address.'
      });
      return;
    }

    setSendLoading(true);
    setStatusMessage(null);

    try {
      await api.post('/send-email', {
        to_email: recipientEmail,
        subject: preview.subject,
        content: preview.body
      });

      setStatusMessage({
        type: 'success',
        text: `Email successfully sent to ${recipientEmail}!`
      });
      
      // Increment parent statistics counter
      incrementEmailsSent(1);

      // Reset form variables
      setSelectedTemplate('');
      setRecipientName('');
      setRecipientEmail('');
      setReason('');
      setPreview(null);
    } catch (error) {
      console.error('Error sending email:', error);
      setStatusMessage({
        type: 'error',
        text: error.response?.data?.detail || 'Failed to send email. Verify if the SMTP server is active.'
      });
    } finally {
      setSendLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {statusMessage && (
        <div className={`alert alert-${statusMessage.type === 'success' ? 'success' : 'error'}`}>
          {statusMessage.type === 'success' ? <CheckCircleIcon size={18} /> : <AlertCircleIcon size={18} />}
          <span>{statusMessage.text}</span>
        </div>
      )}

      <div className="grid-2">
        {/* Form Configuration Card */}
        <Card title="Configure Email" icon={<MailIcon size={18} />}>
          <form onSubmit={handleGeneratePreview} className="form-grid">
            <Select
              id="template-select"
              label="Email Template"
              value={selectedTemplate}
              onChange={(e) => setSelectedTemplate(e.target.value)}
              options={templateOptions}
              placeholder="Select an HR Template..."
              required
            />

            <Input
              id="recipient-name"
              label="Recipient Name"
              placeholder="e.g. John Doe"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              required
            />

            <Input
              id="recipient-email"
              label="Recipient Email Address"
              type="email"
              placeholder="e.g. john.doe@company.com"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              required
            />

            <Input
              id="reason-reason"
              label="Reason / Key Details"
              placeholder="e.g. Repeated misconduct, Q4 Performance goals, Annual Policy Revision"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />

            <div style={{ marginTop: '12px' }}>
              <Button 
                type="submit" 
                variant="secondary" 
                loading={previewLoading}
                disabled={previewLoading}
                style={{ width: '100%' }}
              >
                Generate Preview
              </Button>
            </div>
          </form>
        </Card>

        {/* Live Preview Panel */}
        <Card title="Live Subject & Body Preview" icon={<SendIcon size={18} />}>
          {preview ? (
            <div className="preview-container">
              <div className="preview-card">
                <div className="preview-field">
                  <div className="preview-label">To Email:</div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {recipientEmail || '(Enter recipient email to preview header)'}
                  </div>
                </div>

                <div className="preview-field">
                  <div className="preview-label">Subject Line:</div>
                  <div className="preview-value-subject">{preview.subject}</div>
                </div>

                <div className="preview-field">
                  <div className="preview-label">Email Body:</div>
                  <div className="preview-value-body">{preview.body}</div>
                </div>
              </div>

              <div style={{ marginTop: '24px' }}>
                <Button 
                  onClick={handleSendEmail} 
                  variant="primary" 
                  loading={sendLoading}
                  disabled={sendLoading || !recipientEmail}
                  icon={<SendIcon size={16} />}
                  style={{ width: '100%' }}
                >
                  Send Automated Email
                </Button>
              </div>
            </div>
          ) : (
            <div 
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
                minHeight: '260px',
                color: 'var(--text-muted)',
                border: '2px dashed var(--border-color)',
                borderRadius: '8px',
                padding: '24px',
                textAlign: 'center'
              }}
            >
              <MailIcon size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
              <p style={{ fontWeight: 500 }}>No Preview Generated</p>
              <p style={{ fontSize: '0.85rem', marginTop: '4px' }}>
                Select a template, fill in the employee parameters, and click "Generate Preview" to review email content before sending.
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
