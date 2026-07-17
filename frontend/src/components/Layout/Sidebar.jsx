import React from 'react';
import { HomeIcon, MailIcon, UsersIcon, FileTextIcon, ClipboardIcon, XIcon, SendIcon } from '../UI/Icons';

export default function Sidebar({ activeTab, setActiveTab, isOpen, setIsOpen }) {
  const menuItems = [
    { id: 'home', label: 'Dashboard Home', icon: HomeIcon },
    { id: 'single', label: 'Single Email', icon: MailIcon },
    { id: 'bulk', label: 'Bulk Campaign', icon: SendIcon },
    { id: 'templates', label: 'Templates Library', icon: FileTextIcon },
    { id: 'surveys', label: 'Employee Engagement Survey', icon: ClipboardIcon },
    { id: 'employees', label: 'Employee Management', icon: UsersIcon },
  ];

  return (
    <>
      {/* Mobile Backdrop shadow */}
      {isOpen && (
        <div 
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.4)',
            backdropFilter: 'blur(4px)',
            zIndex: 95,
          }}
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <MailIcon size={24} className="text-primary" />
          <span>MailFlow Portal</span>
          <button 
            className="menu-toggle" 
            style={{ marginLeft: 'auto', color: 'white' }}
            onClick={() => setIsOpen(false)}
          >
            <XIcon size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {menuItems.map((item) => {
            const IconComponent = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsOpen(false); // Close on mobile navigation
                }}
                className={`sidebar-item ${isActive ? 'active' : ''}`}
                style={{ border: 'none', background: 'none', width: '100%', textAlign: 'left' }}
              >
                <IconComponent size={20} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div>Email Automation Platform</div>
          <div>Version 1.0.0 (Production)</div>
        </div>
      </aside>
    </>
  );
}
