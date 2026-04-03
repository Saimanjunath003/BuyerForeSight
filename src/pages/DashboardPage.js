import React, { useState, useEffect } from 'react';
import { RefreshCw, Zap, AlertTriangle } from 'lucide-react';
import { getTickets, getAnalytics, checkEscalations } from '../utils/api';
import { getSeverityBadge, getStatusBadge, timeAgo, getCategoryIcon } from '../utils/helpers';
import TicketDetail from '../components/TicketDetail';
import { useToast } from '../hooks/useToast';

const DashboardPage = ({ onNavigate }) => {
  const toast = useToast();
  const [tickets, setTickets] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [checkingEscalations, setCheckingEscalations] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [t, a] = await Promise.all([getTickets(), getAnalytics()]);
      setTickets(t);
      setAnalytics(a);
    } catch { toast.error('Failed to load dashboard'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleCheckEscalations = async () => {
    setCheckingEscalations(true);
    try {
      const r = await checkEscalations();
      toast.info(`Escalation check complete. ${r.escalated} ticket(s) escalated.`);
      load();
    } catch { toast.error('Escalation check failed'); }
    finally { setCheckingEscalations(false); }
  };

  const recent = tickets.slice(0, 8);
  const criticalOpen = tickets.filter(t => t.severity === 'Critical' && !['Resolved', 'Closed'].includes(t.status));
  const unassigned = tickets.filter(t => t.status === 'New' && !t.assignee_id);

  if (loading) return <div className="loading"><div className="spinner" /> Loading dashboard...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-subtitle">Overview of your support operations</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary" onClick={handleCheckEscalations} disabled={checkingEscalations}>
            <AlertTriangle size={13} />
            {checkingEscalations ? 'Checking...' : 'Check Escalations'}
          </button>
          <button className="btn btn-secondary" onClick={load}>
            <RefreshCw size={13} />
          </button>
          <button className="btn btn-primary" onClick={() => onNavigate('new-ticket')}>
            <Zap size={13} /> New Ticket
          </button>
        </div>
      </div>

      {/* Stats */}
      {analytics && (
        <div className="stat-grid">
          <div className="stat-card" style={{ '--accent-color': 'var(--accent-cyan)' }}>
            <div className="stat-label">🎫 Total Tickets</div>
            <div className="stat-value">{analytics.total_tickets}</div>
            <div className="stat-sub">all time</div>
          </div>
          <div className="stat-card" style={{ '--accent-color': 'var(--accent-orange)' }}>
            <div className="stat-label">🔓 Open</div>
            <div className="stat-value" style={{ color: analytics.open_tickets > 10 ? 'var(--accent-orange)' : 'var(--text-primary)' }}>
              {analytics.open_tickets}
            </div>
            <div className="stat-sub">awaiting resolution</div>
          </div>
          <div className="stat-card" style={{ '--accent-color': 'var(--accent-green)' }}>
            <div className="stat-label">✅ Resolved</div>
            <div className="stat-value">{analytics.resolved_tickets}</div>
            <div className="stat-sub">completed</div>
          </div>
          <div className="stat-card" style={{ '--accent-color': 'var(--accent-purple)' }}>
            <div className="stat-label">🤖 Auto-Resolved</div>
            <div className="stat-value">{analytics.auto_resolved_tickets}</div>
            <div className="stat-sub">by AI instantly</div>
          </div>
          <div className="stat-card" style={{ '--accent-color': analytics.escalated_tickets > 0 ? 'var(--accent-red)' : 'var(--text-muted)' }}>
            <div className="stat-label">⚠ Escalated</div>
            <div className="stat-value" style={{ color: analytics.escalated_tickets > 0 ? 'var(--accent-red)' : undefined }}>
              {analytics.escalated_tickets}
            </div>
            <div className="stat-sub">SLA breached</div>
          </div>
          <div className="stat-card" style={{ '--accent-color': 'var(--accent-yellow)' }}>
            <div className="stat-label">📊 AI Success</div>
            <div className="stat-value">
              {analytics.auto_resolution_success_rate != null ? `${analytics.auto_resolution_success_rate}%` : '—'}
            </div>
            <div className="stat-sub">helpful feedback</div>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 16 }}>
        {/* Recent tickets */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Recent Tickets</span>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('tickets')}>View all →</button>
          </div>
          {recent.length === 0 ? (
            <div className="empty" style={{ padding: 30 }}>
              <div style={{ fontSize: 30, marginBottom: 8 }}>🎫</div>
              <div className="empty-title">No tickets yet</div>
              <div className="empty-text">Submit your first ticket to get started</div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Subject</th>
                    <th>Category</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Age</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map(t => (
                    <tr key={t.id} onClick={() => setSelectedId(t.id)}>
                      <td><span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>#{t.id}</span></td>
                      <td className="primary" style={{ maxWidth: 220 }}>
                        <div className="truncate" style={{ fontSize: 13 }}>{t.title}</div>
                      </td>
                      <td><span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{getCategoryIcon(t.category)} {t.category}</span></td>
                      <td><span className={`badge ${getSeverityBadge(t.severity)}`}>{t.severity}</span></td>
                      <td><span className={`badge ${getStatusBadge(t.status)}`}>{t.status}</span></td>
                      <td><span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>{timeAgo(t.created_at)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right sidebar panels */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Critical alerts */}
          <div className="card">
            <div className="card-header">
              <span className="card-title" style={{ color: criticalOpen.length > 0 ? 'var(--accent-red)' : undefined }}>
                🚨 Critical Open ({criticalOpen.length})
              </span>
            </div>
            {criticalOpen.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '14px 0', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                ✅ No critical issues
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {criticalOpen.slice(0, 5).map(t => (
                  <div key={t.id} onClick={() => setSelectedId(t.id)}
                    style={{ background: 'var(--accent-red-dim)', border: '1px solid rgba(255,23,68,0.2)', borderRadius: 'var(--radius)', padding: '8px 10px', cursor: 'pointer', transition: 'border-color 0.15s' }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }} className="truncate">{t.title}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--accent-red)' }}>{t.department || 'Unassigned'}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)' }}>{timeAgo(t.created_at)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Unassigned */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">📥 Unassigned ({unassigned.length})</span>
            </div>
            {unassigned.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '14px 0', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                ✅ All tickets assigned
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {unassigned.slice(0, 5).map(t => (
                  <div key={t.id} onClick={() => setSelectedId(t.id)}
                    style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '8px 10px', cursor: 'pointer' }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }} className="truncate">{t.title}</div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                      <span className={`badge ${getSeverityBadge(t.severity)}`}>{t.severity}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)' }}>{timeAgo(t.created_at)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick actions */}
          <div className="card">
            <div className="card-title" style={{ marginBottom: 10 }}>Quick Actions</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <button className="btn btn-primary btn-sm" onClick={() => onNavigate('new-ticket')} style={{ justifyContent: 'flex-start' }}>
                <Zap size={12} /> Submit New Ticket
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('employees')} style={{ justifyContent: 'flex-start' }}>
                👥 Manage Directory
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('analytics')} style={{ justifyContent: 'flex-start' }}>
                📊 View Analytics
              </button>
            </div>
          </div>
        </div>
      </div>

      {selectedId && (
        <TicketDetail ticketId={selectedId} onClose={() => setSelectedId(null)} onUpdate={load} />
      )}
    </div>
  );
};

export default DashboardPage;
