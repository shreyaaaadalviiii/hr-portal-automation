import React, { useState } from 'react';
import Card from '../components/UI/Card';
import Button from '../components/UI/Button';
import { Input } from '../components/UI/FormControls';
import { FileTextIcon, XIcon } from '../components/UI/Icons';

export default function Templates({ templates = [] }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  // Filter templates based on search term
  const filteredTemplates = templates.filter(t => 
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.subject.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Search Header */}
      <Card>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>HR Notification Templates</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Browse, search, and preview pre-configured corporate communications templates and placeholder structures.
            </p>
          </div>
          <div style={{ width: '100%', maxWidth: '320px' }}>
            <Input
              id="search-templates"
              placeholder="Search templates or subject lines..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </Card>

      {/* Grid of Templates */}
      {filteredTemplates.length > 0 ? (
        <div className="templates-grid">
          {filteredTemplates.map((template) => (
            <div key={template.id} className="template-card">
              <div>
                <div className="template-name" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FileTextIcon size={18} className="text-primary" />
                  <span>{template.name}</span>
                </div>
                <div className="template-subject" style={{ minHeight: '80px' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '4px' }}>
                    PREDEFINED SUBJECT:
                  </div>
                  <div style={{ fontWeight: 500, fontSize: '0.875rem' }}>{template.subject}</div>
                </div>
              </div>
              <div className="template-footer" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', marginTop: '12px' }}>
                <span className="badge badge-primary">ID: #{template.id}</span>
                <Button 
                  variant="secondary" 
                  onClick={() => setSelectedTemplate(template)}
                  style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                >
                  Show Full Preview
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div 
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '260px',
            color: 'var(--text-muted)',
            border: '2px dashed var(--border-color)',
            borderRadius: '8px',
            backgroundColor: 'var(--bg-card)',
            padding: '24px',
            textAlign: 'center'
          }}
        >
          <FileTextIcon size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
          <p style={{ fontWeight: 500 }}>No Templates Found</p>
          <p style={{ fontSize: '0.85rem', marginTop: '4px' }}>
            Try adjusting your search query.
          </p>
        </div>
      )}

      {/* Modal / Overlay Drawer for Template Schema Details */}
      {selectedTemplate && (
        <div 
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.4)',
            backdropFilter: 'blur(4px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
        >
          <div 
            className="card" 
            style={{ 
              width: '100%', 
              maxWidth: '640px', 
              boxShadow: 'var(--shadow-lg)', 
              position: 'relative',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
          >
            <button 
              onClick={() => setSelectedTemplate(null)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-muted)'
              }}
            >
              <XIcon size={20} />
            </button>

            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <FileTextIcon size={20} className="text-primary" />
              <span>{selectedTemplate.name} Template Blueprint</span>
            </h3>
            
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Review the structured subject line and body layout with dynamic variables.
            </p>

            <div className="preview-field" style={{ marginBottom: '12px' }}>
              <div className="preview-label">Predefined Subject:</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)', backgroundColor: '#f8fafc', padding: '10px 14px', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                {selectedTemplate.subject}
              </div>
            </div>

            <div className="preview-field" style={{ marginBottom: '20px' }}>
              <div className="preview-label">Predefined Professional Body:</div>
              <div 
                className="preview-value-body"
                style={{ 
                  fontFamily: 'var(--font-sans)', 
                  fontSize: '0.9rem', 
                  backgroundColor: '#f8fafc', 
                  padding: '16px', 
                  borderRadius: '6px', 
                  border: '1px solid var(--border-color)',
                  lineHeight: '1.6',
                  whiteSpace: 'pre-wrap'
                }}
              >
                {selectedTemplate.body_template || "Body layout blueprint loading..."}
              </div>
            </div>

            <div className="preview-field" style={{ marginBottom: '24px' }}>
              <div className="preview-label">Active Variable Placeholders:</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
                <span className="badge badge-primary">{"{{recipient_name}}"}</span>
                <span className="badge badge-primary">{"{{reason}}"}</span>
                <span className="badge badge-primary">{"{{date}}"} (Auto)</span>
                <span className="badge badge-primary">{"{{company_name}}"} (Auto)</span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <Button variant="secondary" onClick={() => setSelectedTemplate(null)}>
                Close Preview
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
