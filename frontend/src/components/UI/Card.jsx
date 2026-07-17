import React from 'react';

export default function Card({ children, title, icon, action, className, style }) {
  return (
    <div className={`card ${className || ''}`} style={style}>
      {(title || icon || action) && (
        <div className="card-header">
          <div className="card-title">
            {icon && <span className="card-icon">{icon}</span>}
            {title && <span>{title}</span>}
          </div>
          {action && <div className="card-action">{action}</div>}
        </div>
      )}
      <div className="card-body">
        {children}
      </div>
    </div>
  );
}
