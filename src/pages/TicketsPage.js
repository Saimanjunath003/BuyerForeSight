import React, { useState, useEffect, useCallback } from 'react';
import { Search, RefreshCw, Filter } from 'lucide-react';
import { getTickets } from '../utils/api';
import { getSeverityBadge, getStatusBadge, getSentimentClass, timeAgo, getCategoryIcon, STATUSES, SEVERITIES, CATEGORIES, DEPARTMENTS } from '../utils/helpers';
import TicketDetail from '../components/TicketDetail';
import { useToast } from '../hooks/useToast';

const TicketsPage = () => {
  const toast = useToast();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [filters, setFilters] = useState({ status: '', severity: '', category: '', department: '', search: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.severity) params.severity = filters.severity;
      if (filters.category) params.category = filters.category;
      if (filters.department) params.department = filters.department;
      if (filters.search) params.search = filters.search;
      const data = await getTickets(params);
      setTickets(data);
    } catch { toast.error('Failed to load tickets'); }
    finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const setFilter = (key, val) => setFilters(prev => ({ ...prev, [key]: val }));

  const getSeverityDot = (sev) => {
    const colors = { Critical: 'var(--accent-red)', High: 'var(--accent-orange)', Medium: 'var(--accent-yellow)', Low: 'var(--accent-green)' };
    return <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: colors[sev] || 'var(--text-muted)', marginRight: 6, flexShrink: 0 }} />;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Tickets</div>
          <div className="page-subtitle">{tickets.length} tickets matching current filters</div>
        </div>
        <button className="btn btn-secondary" onClick={load}>
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <div className="search-wrapper">
          <Search className="search-icon" />
          <input className="search-input" placeholder="Search tickets..."
            value={filters.search} onChange={e => setFilter('search', e.target.value)}
            onKeyDown={e => e.key === 'Enter' && load()} />
        </div>
        <select className="filter-select" value={filters.status} onChange={e => setFilter('status', e.target.value)}>
          <option value="">All Statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.severity} onChange={e => setFilter('severity', e.target.value)}>
          <option value="">All Severities</option>
          {SEVERITIES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.category} onChange={e => setFilter('category', e.target.value)}>
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="filter-select" value={filters.department} onChange={e => setFilter('department', e.target.value)}>
          <option value="">All Departments</option>
          {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="loading"><div className="spinner" /> Loading tickets...</div>
      ) : tickets.length === 0 ? (
        <div className="card">
          <div className="empty">
            <div style={{ fontSize: 36, marginBottom: 10 }}>🎫</div>
            <div className="empty-title">No tickets found</div>
            <div className="empty-text">Try adjusting your filters or submit a new ticket</div>
          </div>
        </div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Subject</th>
                <th>Category</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Department</th>
                <th>Assignee</th>
                <th>Sentiment</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map(t => (
                <tr key={t.id} onClick={() => setSelectedId(t.id)}>
                  <td>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>#{t.id}</span>
                    {t.escalated && <span title="Escalated" style={{ marginLeft: 4 }}>⚠️</span>}
                  </td>
                  <td className="primary" style={{ maxWidth: 260 }}>
                    <div className="truncate">{t.title}</div>
                    {t.resolution_path === 'auto-resolve' && (
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--accent-cyan)', letterSpacing: '1px' }}>🤖 AUTO</span>
                    )}
                  </td>
                  <td>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                      {getCategoryIcon(t.category)} {t.category}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      {getSeverityDot(t.severity)}
                      <span className={`badge ${getSeverityBadge(t.severity)}`}>{t.severity}</span>
                    </div>
                  </td>
                  <td><span className={`badge ${getStatusBadge(t.status)}`}>{t.status}</span></td>
                  <td>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{t.department || '—'}</span>
                  </td>
                  <td>
                    {t.assignee ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{
                          width: 22, height: 22, borderRadius: '50%',
                          background: 'linear-gradient(135deg, var(--accent-purple), var(--accent-cyan))',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 9, fontWeight: 700, color: 'var(--bg-primary)', flexShrink: 0
                        }}>
                          {t.assignee.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </div>
                        <span style={{ fontSize: 12 }}>{t.assignee.name.split(' ')[0]}</span>
                      </div>
                    ) : <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>}
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span className={`sentiment-dot ${getSentimentClass(t.sentiment)}`} />
                      <span style={{ fontSize: 11 }}>{t.sentiment}</span>
                    </div>
                  </td>
                  <td>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>
                      {timeAgo(t.created_at)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedId && (
        <TicketDetail
          ticketId={selectedId}
          onClose={() => setSelectedId(null)}
          onUpdate={load}
        />
      )}
    </div>
  );
};

export default TicketsPage;
