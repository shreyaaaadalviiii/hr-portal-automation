import React from 'react';
import Card from '../components/UI/Card';
import StatsCard from '../components/UI/StatsCard';
import { MailIcon, UsersIcon, FileTextIcon, ClockIcon, CheckCircleIcon } from '../components/UI/Icons';

export default function DashboardHome({ templatesCount, setActiveTab, stats = { totalSent: 1248, bulkCampaigns: 14 } }) {
  const recentActivities = [
    {
      id: 1,
      title: "Bulk Campaign: 'Annual Policy Renewal' Sent",
      meta: "To 450 recipients • Success: 448 • Failed: 2",
      time: "2 hours ago",
      icon: <UsersIcon size={16} />,
      iconClass: "primary"
    },
    {
      id: 2,
      title: "Single Email Preview Generated",
      meta: "Job Termination Notice preview for recipient 'John'",
      time: "4 hours ago",
      icon: <FileTextIcon size={16} />,
      iconClass: "warning"
    },
    {
      id: 3,
      title: "Single Email: 'Employment Offer Letter' Sent",
      meta: "Sent to target: candidate.jane@gmail.com",
      time: "1 day ago",
      icon: <CheckCircleIcon size={16} />,
      iconClass: "success"
    },
    {
      id: 4,
      title: "New Template Saved",
      meta: "Template 'Q3 Performance Evaluation Notice' added",
      time: "3 days ago",
      icon: <FileTextIcon size={16} />,
      iconClass: "primary"
    }
  ];

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="stats-grid">
        <StatsCard 
          label="Total Emails Sent" 
          value={stats.totalSent.toLocaleString()} 
          change="+12.5% this month" 
          changeDirection="up"
          icon={<MailIcon size={24} />}
          variant="primary"
        />
        
        <StatsCard 
          label="Bulk Campaigns" 
          value={stats.bulkCampaigns.toLocaleString()} 
          change="+3 new this week" 
          changeDirection="up"
          icon={<UsersIcon size={24} />}
          variant="success"
        />
        
        <StatsCard 
          label="Templates Available" 
          value={templatesCount} 
          change="Updated live" 
          changeDirection="neutral"
          icon={<FileTextIcon size={24} />}
          variant="warning"
        />
      </div>

      <div className="grid-2">
        {/* Recent Activity Log */}
        <Card title="Recent Activity" icon={<ClockIcon size={18} />}>
          <div className="activity-list">
            {recentActivities.map((act) => (
              <div key={act.id} className="activity-item">
                <div className={`activity-icon stat-icon-wrapper ${act.iconClass}`} style={{ padding: '8px' }}>
                  {act.icon}
                </div>
                <div className="activity-details">
                  <div className="activity-title">{act.title}</div>
                  <div className="activity-meta">
                    <span>{act.meta}</span>
                    <span>•</span>
                    <span>{act.time}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Shortcut Quick Panel */}
        <Card title="Quick Actions" icon={<MailIcon size={18} />}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>
              Select a task below to get started with template previews and secure email automation.
            </p>
            
            <button 
              className="btn btn-primary btn-block" 
              onClick={() => setActiveTab('single')}
              style={{ display: 'flex', width: '100%' }}
            >
              <MailIcon size={16} />
              <span>Compose Single Email</span>
            </button>
            
            <button 
              className="btn btn-secondary btn-block" 
              onClick={() => setActiveTab('bulk')}
              style={{ display: 'flex', width: '100%' }}
            >
              <UsersIcon size={16} />
              <span>Launch Bulk Campaign</span>
            </button>
            
            <button 
              className="btn btn-secondary btn-block" 
              onClick={() => setActiveTab('templates')}
              style={{ display: 'flex', width: '100%' }}
            >
              <FileTextIcon size={16} />
              <span>Manage Templates</span>
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
