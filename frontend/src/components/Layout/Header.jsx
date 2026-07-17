import React from 'react';
import { MenuIcon, ServerIcon } from '../UI/Icons';

export default function Header({ activeTab, sidebarOpen, setSidebarOpen, apiConnected }) {
  const getTabTitle = () => {
    switch (activeTab) {
      case 'home':
        return 'Dashboard Overview';
      case 'single':
        return 'Single Email Automation';
      case 'bulk':
        return 'Bulk Email Campaign';
      case 'templates':
        return 'Templates Library';
      case 'surveys':
        return 'Employee Engagement Survey Module';
      default:
        return 'Dashboard';
    }
  };

  return (
    <header className="header">
      <div className="header-title-section">
        <button 
          className="menu-toggle" 
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label="Toggle Sidebar"
        >
          <MenuIcon size={24} />
        </button>
        <h1 className="header-title">{getTabTitle()}</h1>
      </div>

      <div className="header-actions">
        {/* API connection status indicator */}
        <div className="header-status" title={apiConnected ? "Connected to FastAPI Backend" : "Unable to reach backend"}>
          <ServerIcon size={16} />
          <span>API Status:</span>
          <span className={`status-dot ${apiConnected ? 'online' : 'offline'}`} />
          <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>
            {apiConnected ? 'Online' : 'Offline'}
          </span>
        </div>

        {/* User profile section */}
        <div className="user-profile">
          <div className="user-avatar">HR</div>
          <div className="user-info" style={{ display: 'none' /* Hidden on mobile */ }}>
            <span className="user-name">HR Administrator</span>
            <span className="user-role">Communications Dept</span>
          </div>
          {/* Workaround to show user info on desktop cleanly */}
          <div className="desktop-only-user-info" style={{ display: 'flex', flexDirection: 'column' }}>
            <span className="user-name">Admin User</span>
            <span className="user-role">HR Operations</span>
          </div>
        </div>
      </div>
    </header>
  );
}
