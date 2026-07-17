import React from 'react';

// Wrapper for form groups
export function FormGroup({ label, id, error, children, className = '' }) {
  return (
    <div className={`form-group ${className}`}>
      {label && <label htmlFor={id} className="form-label">{label}</label>}
      {children}
      {error && <span style={{ fontSize: '0.8rem', color: 'var(--danger)', marginTop: '4px', fontWeight: 500 }}>{error}</span>}
    </div>
  );
}

// Text / Email Input component
export function Input({ 
  id, 
  label, 
  type = 'text', 
  value, 
  onChange, 
  placeholder, 
  required = false, 
  error, 
  className = '', 
  ...props 
}) {
  return (
    <FormGroup label={label} id={id} error={error} className={className}>
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className="form-control"
        {...props}
      />
    </FormGroup>
  );
}

// Select Dropdown component
export function Select({ 
  id, 
  label, 
  value, 
  onChange, 
  options = [], 
  placeholder = 'Select option', 
  required = false, 
  error, 
  className = '', 
  ...props 
}) {
  return (
    <FormGroup label={label} id={id} error={error} className={className}>
      <select
        id={id}
        value={value}
        onChange={onChange}
        required={required}
        className="form-control"
        {...props}
      >
        <option value="">{placeholder}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </FormGroup>
  );
}

// Multi-line Textarea component
export function Textarea({ 
  id, 
  label, 
  value, 
  onChange, 
  placeholder, 
  required = false, 
  error, 
  className = '', 
  rows = 4, 
  ...props 
}) {
  return (
    <FormGroup label={label} id={id} error={error} className={className}>
      <textarea
        id={id}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        rows={rows}
        className="form-control"
        {...props}
      />
    </FormGroup>
  );
}
