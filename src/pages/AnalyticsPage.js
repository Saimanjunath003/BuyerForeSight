import React, { useState, useEffect } from 'react';
import { RefreshCw, TrendingUp, Zap, AlertTriangle, CheckCircle } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { getAnalytics } from '../utils/api';
import { useToast } from '../hooks/useToast';

const COLORS = [
  'var(--accent-cyan)', 'var(--accent-purple)', 'var(--accent-green)',
  'var(--accent-orange)', 'var(--accent-red)', 'var(--accent-yellow)',
  '#60a5fa', '#f472b6'
];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-bright)', borderRadius: 8, padding: '8px 12px' }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ fontSize: 13, fontWeight: 700, color: p.color || 'var(--accent-cyan)' }}>
          {p.value} {p.name}
        </div>
      ))}
    </div>
  );
};

const AnalyticsPage = () => {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const d = await getAnalytics();
      setData(d);
    } catch { toast.error('Failed to load analytics'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <div className="loading"><div className="spinner" /> Loading analytics...</div>;
  if (!data) return null;

  const topStats = [
    { label: 'Total Tickets', value: data.total_tickets, color: 'var(--accent-cyan)', sub: 'all time', icon: '🎫' },
    { label: 'Open', value: data.open_tickets, color: 'var(--accent-orange)', sub: 'awaiting resolution', icon: '🔓' },
    { label: 'Resolved', value: data.resolved_tickets, color: 'var(--accent-green)', sub: 'completed', icon: '✅' },
    { label: 'Auto-Resolved', value: data.auto_resolved_tickets, color: 'var(--accent-purple)', sub: 'by AI', icon: '🤖' },
    { label: 'Escalated', value: data.escalated_tickets, color: 'var(--accent-red)', sub: 'SLA breached', icon: '⚠️' },
    {
      label: 'AI Success Rate',
      value: data.auto_resolution_success_rate != null ? `${data.auto_resolution_success_rate}%` : 'N/A',
      color: 'var(--accent-yellow)',
      sub: 'helpful feedback',
      icon: '📊'
    },
  ];

  const severityOrder = ['Critical', 'High', 'Medium', 'Low'];
  const severityColors = {
    Critical: 'var(--accent-red)', High: 'var(--accent-orange)',
    Medium: 'var(--accent-yellow)', Low: 'var(--accent-green)'
  };

  const severityData = severityOrder
    .map(s => ({ name: s, count: data.severity_breakdown.find(x => x.severity === s)?.count || 0 }))
    .filter(s => s.count > 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Analytics</div>
          <div className="page-subtitle">Operational insights and performance metrics</div>
        </div>
        <button className="btn btn-secondary" onClick={load}><RefreshCw size={13} /> Refresh</button>
      </div>

      {/* Top stats */}
      <div className="stat-grid">
        {topStats.map(stat => (
          <div key={stat.label} className="stat-card" style={{ '--accent-color': stat.color }}>
            <div className="stat-label">{stat.icon} {stat.label}</div>
            <div className="stat-value" style={{ color: stat.color }}>{stat.value}</div>
            <div className="stat-sub">{stat.sub}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        {/* Department load */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Department Ticket Load</span>
          </div>
          {data.department_breakdown.length === 0 ? (
            <div className="empty" style={{ padding: 30 }}>
              <div className="empty-title">No data yet</div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={data.department_breakdown} margin={{ top: 4, right: 8, bottom: 4, left: -20 }}>
                <XAxis dataKey="department" tick={{ fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'Space Mono' }} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'Space Mono' }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" name="tickets" fill="var(--accent-cyan)" radius={[4, 4, 0, 0]}>
                  {data.department_breakdown.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Severity breakdown */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Severity Distribution</span>
          </div>
          {severityData.length === 0 ? (
            <div className="empty" style={{ padding: 30 }}>
              <div className="empty-title">No data yet</div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={severityData} cx="50%" cy="50%" outerRadius={75} dataKey="count" nameKey="name" label={({ name, value }) => `${name}: ${value}`} labelLine={false} fontSize={10}>
                  {severityData.map((entry, i) => (
                    <Cell key={i} fill={severityColors[entry.name] || COLORS[i]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          )}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 8, justifyContent: 'center' }}>
            {severityData.map(s => (
              <div key={s.name} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: severityColors[s.name], display: 'inline-block' }} />
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>{s.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        {/* Avg resolution time */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Avg Resolution Time by Department</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>hours</span>
          </div>
          {data.avg_resolution_by_department.length === 0 ? (
            <div className="empty" style={{ padding: 30 }}>
              <div className="empty-title">No resolved tickets yet</div>
              <div className="empty-text">Data appears once tickets are resolved</div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={data.avg_resolution_by_department} margin={{ top: 4, right: 8, bottom: 4, left: -20 }}>
                <XAxis dataKey="department" tick={{ fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'Space Mono' }} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'Space Mono' }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="avg_hours" name="avg hours" fill="var(--accent-purple)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Top categories */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Top Ticket Categories</span>
          </div>
          {data.top_categories.length === 0 ? (
            <div className="empty" style={{ padding: 30 }}>
              <div className="empty-title">No data yet</div>
            </div>
          ) : (
            <div>
              {data.top_categories.map((cat, i) => {
                const max = data.top_categories[0].count;
                const pct = Math.round((cat.count / max) * 100);
                return (
                  <div key={cat.category} style={{ marginBottom: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 600 }}>
                        #{i + 1} {cat.category}
                      </span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
                        {cat.count} tickets
                      </span>
                    </div>
                    <div style={{ height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
                      <div style={{
                        height: '100%', width: `${pct}%`,
                        background: COLORS[i],
                        borderRadius: 2, transition: 'width 0.5s ease'
                      }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* AI performance */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">⚡ AI Performance Summary</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
          {[
            {
              icon: '🤖',
              label: 'Auto-Resolution Rate',
              value: data.total_tickets > 0
                ? `${Math.round((data.auto_resolved_tickets / data.total_tickets) * 100)}%`
                : '0%',
              sub: `${data.auto_resolved_tickets} of ${data.total_tickets} tickets`
            },
            {
              icon: '👍',
              label: 'User Satisfaction',
              value: data.auto_resolution_success_rate != null ? `${data.auto_resolution_success_rate}%` : 'No data',
              sub: 'Based on helpful feedback'
            },
            {
              icon: '⚠️',
              label: 'Escalation Rate',
              value: data.total_tickets > 0
                ? `${Math.round((data.escalated_tickets / data.total_tickets) * 100)}%`
                : '0%',
              sub: `${data.escalated_tickets} tickets escalated`
            },
            {
              icon: '✅',
              label: 'Resolution Rate',
              value: data.total_tickets > 0
                ? `${Math.round((data.resolved_tickets / data.total_tickets) * 100)}%`
                : '0%',
              sub: `${data.resolved_tickets} resolved`
            },
          ].map(item => (
            <div key={item.label} style={{
              background: 'var(--bg-secondary)', borderRadius: 'var(--radius)',
              padding: '14px 16px', border: '1px solid var(--border)'
            }}>
              <div style={{ fontSize: 22, marginBottom: 6 }}>{item.icon}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: 4 }}>
                {item.label}
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>
                {item.value}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', marginTop: 3 }}>{item.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;
