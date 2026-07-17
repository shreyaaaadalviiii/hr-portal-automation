import React from 'react';

export default function Progress({ value = 0, max = 100, label = '', showPercentage = true }) {
  // Prevent division by zero
  const safeMax = max <= 0 ? 100 : max;
  const percentage = Math.round((value / safeMax) * 100);
  const clampedPercentage = Math.min(100, Math.max(0, percentage));

  return (
    <div className="progress-container">
      {(label || showPercentage) && (
        <div className="progress-header">
          {label && <span className="progress-label">{label}</span>}
          {showPercentage && <span className="progress-value">{clampedPercentage}%</span>}
        </div>
      )}
      <div className="progress-track">
        <div 
          className={`progress-fill ${clampedPercentage === 100 ? 'success' : ''}`}
          style={{ width: `${clampedPercentage}%` }}
        />
      </div>
    </div>
  );
}
