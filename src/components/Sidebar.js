import React from 'react';
import {
  LayoutDashboard, Ticket, Users, BarChart3, Plus, Zap, Settings
} from 'lucide-react';

const Sidebar = ({ activePage, setActivePage, openTicketCount = 0 }) => {
  const nav = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tickets', label: 'All Tickets', icon: Ticket, badge: openTicketCount },
    { id: 'new-ticket', label: 'New Ticket', icon: Plus },
    { id: 'employees', label: 'Directory', icon: Users },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-text">⚡ NexDesk</div>
        <div className="logo-sub">AI Ticketing System</div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Main</div>
        {nav.map(item => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={`nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => setActivePage(item.id)}
            >
              <Icon size={15} className="nav-icon" />
              {item.label}
              {item.badge > 0 && (
                <span className="nav-badge">{item.badge > 99 ? '99+' : item.badge}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border)' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-muted)', letterSpacing: '0.5px' }}>
          Powered by Claude AI
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-muted)', marginTop: '2px', opacity: 0.6 }}>
          v1.0.0 — NexDesk
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
