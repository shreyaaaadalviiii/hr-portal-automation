import React from 'react';
import { TrendingUpIcon } from './Icons';

export default function StatsCard({ 
  label, 
  value, 
  change = null, 
  changeDirection = 'up', // 'up' | 'neutral'
  icon = null, 
  variant = 'primary' // 'primary' | 'success' | 'warning' 
}) {
  return (
    <div className="stat-card">
      <div className="stat-content">
        <span className="stat-label">{label}</span>
        <span className="stat-value">{value}</span>
        
        {change && (
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span className={`stat-change ${changeDirection}`}>
              {changeDirection === 'up' && <TrendingUpIcon size={12} style={{ marginRight: '2px' }} />}
              <span>{change}</span>
            </span>
          </div>
        )}
      </div>
      
      {icon && (
        <div className={`stat-icon-wrapper ${variant}`}>
          {icon}
        </div>
      )}
    </div>
  );
}
