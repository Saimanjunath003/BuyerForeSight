import React, { useState } from 'react';
import { Zap, Send, AlertCircle } from 'lucide-react';
import { createTicket } from '../utils/api';
import { useToast } from '../hooks/useToast';

const NewTicketPage = ({ onTicketCreated }) => {
  const toast = useToast();
  const [form, setForm] = useState({
    title: '', description: '', submitter_name: '', submitter_email: ''
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleChange = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.description || !form.submitter_name || !form.submitter_email) {
      toast.error('Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      const ticket = await createTicket(form);
      setResult(ticket);
      toast.success('Ticket submitted and analyzed by AI!');
      onTicketCreated && onTicketCreated();
    } catch (err) {
      toast.error('Failed to submit ticket. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (sev) => {
    const map = { Critical: 'var(--accent-red)', High: 'var(--accent-orange)', Medium: 'var(--accent-yellow)', Low: 'var(--accent-green)' };
    return map[sev] || 'var(--text-secondary)';
  };

  if (result) {
    return (
      <div>
        <div className="page-header">
          <div>
            <div className="page-title">Ticket Submitted</div>
            <div className="page-subtitle">AI has analyzed your request</div>
          </div>
        </div>

        <div style={{ maxWidth: 720 }}>
          {/* Success header */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(0,230,118,0.08), rgba(0,212,255,0.08))',
            border: '1px solid rgba(0,230,118,0.25)', borderRadius: 'var(--radius-lg)',
            padding: '20px 24px', marginBottom: 20, display: 'flex', gap: 14, alignItems: 'flex-start'
          }}>
            <div style={{ fontSize: 28 }}>✅</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--text-primary)', marginBottom: 4 }}>
                Ticket #{result.id} — {result.title}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
                {result.resolution_path === 'auto-resolve'
                  ? '🤖 AI auto-resolved this ticket with a response below'
                  : `👤 Routed to ${result.department || 'team'}${result.assignee ? ` → ${result.assignee.name}` : ''}`}
              </div>
            </div>
          </div>

          {/* AI Analysis Panel */}
          <div className="ai-panel">
            <div className="ai-panel-header">
              <span className="ai-panel-tag">⚡ AI ANALYSIS</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>
                {result.confidence_score}% confidence
              </span>
            </div>
            <div className="ai-grid" style={{ marginBottom: 12 }}>
              <div className="ai-item">
                <div className="ai-item-label">Category</div>
                <div className="ai-item-value">{result.category}</div>
              </div>
              <div className="ai-item">
                <div className="ai-item-label">Severity</div>
                <div className="ai-item-value" style={{ color: getSeverityColor(result.severity) }}>
                  {result.severity}
                </div>
              </div>
              <div className="ai-item">
                <div className="ai-item-label">Sentiment</div>
                <div className="ai-item-value">{result.sentiment}</div>
              </div>
              <div className="ai-item">
                <div className="ai-item-label">Est. Resolution</div>
                <div className="ai-item-value">{result.estimated_resolution_hours}h</div>
              </div>
              <div className="ai-item">
                <div className="ai-item-label">Status</div>
                <div className="ai-item-value" style={{ color: 'var(--accent-cyan)' }}>{result.status}</div>
              </div>
              <div className="ai-item">
                <div className="ai-item-label">Department</div>
                <div className="ai-item-value">{result.department || '—'}</div>
              </div>
            </div>
            <div style={{ marginBottom: 8 }}>
              <div className="ai-item-label" style={{ marginBottom: 4 }}>AI SUMMARY</div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{result.ai_summary}</div>
            </div>
            <div>
              <div className="ai-item-label" style={{ marginBottom: 4 }}>CONFIDENCE</div>
              <div className="confidence-bar" style={{ maxWidth: 200 }}>
                <div className="confidence-fill" style={{ width: `${result.confidence_score}%` }} />
              </div>
            </div>
          </div>

          {/* Auto-resolve response */}
          {result.resolution_path === 'auto-resolve' && result.ai_response && (
            <div className="card" style={{ marginBottom: 18 }}>
              <div className="card-header">
                <span className="card-title">🤖 AI Response</span>
                <span className="badge badge-autoresolved">Auto-Resolved</span>
              </div>
              <div className="auto-response">{result.ai_response}</div>
              <div style={{ marginTop: 14 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', marginBottom: 8 }}>
                  WAS THIS HELPFUL?
                </div>
                <FeedbackSection ticketId={result.id} />
              </div>
            </div>
          )}

          {/* Assignee info */}
          {result.assignee && (
            <div className="card" style={{ marginBottom: 18 }}>
              <div className="card-header"><span className="card-title">👤 Assigned To</span></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="emp-avatar" style={{ width: 44, height: 44, fontSize: 16 }}>
                  {result.assignee.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                </div>
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: 14 }}>{result.assignee.name}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
                    {result.assignee.role} · {result.assignee.department}
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                    {result.assignee.email}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-primary" onClick={() => setResult(null)}>
              <Send size={13} /> Submit Another
            </button>
            <button className="btn btn-secondary" onClick={() => onTicketCreated && onTicketCreated('tickets')}>
              View All Tickets
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">New Ticket</div>
          <div className="page-subtitle">AI will analyze and route your request automatically</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20, maxWidth: 900 }}>
        <div className="card">
          <form onSubmit={handleSubmit}>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Your Name</label>
                <input className="form-input" name="submitter_name" value={form.submitter_name}
                  onChange={handleChange} placeholder="Full name" />
              </div>
              <div className="form-group">
                <label className="form-label">Your Email</label>
                <input className="form-input" type="email" name="submitter_email" value={form.submitter_email}
                  onChange={handleChange} placeholder="you@company.com" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Subject</label>
              <input className="form-input" name="title" value={form.title}
                onChange={handleChange} placeholder="Brief description of your issue" />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" name="description" value={form.description}
                onChange={handleChange} placeholder="Describe your issue in detail. Include any error messages, steps to reproduce, urgency, and impact." style={{ minHeight: 160 }} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}
              style={{ width: '100%', justifyContent: 'center', padding: '11px' }}>
              {loading ? (
                <><div className="spinner" style={{ width: 14, height: 14 }} /> Analyzing with AI...</>
              ) : (
                <><Zap size={14} /> Submit & Analyze with AI</>
              )}
            </button>
          </form>
        </div>

        {/* Info panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card">
            <div className="card-title" style={{ marginBottom: 12 }}>⚡ What happens next</div>
            {[
              { icon: '🔍', title: 'AI Analysis', desc: 'Claude reads and classifies your ticket instantly' },
              { icon: '🎯', title: 'Smart Routing', desc: 'Routed to the right team & person based on skills' },
              { icon: '🤖', title: 'Auto-Resolve', desc: 'Simple issues are resolved with an instant response' },
              { icon: '📊', title: 'Full Tracking', desc: 'Complete lifecycle tracking until resolution' },
            ].map((step, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
                <span style={{ fontSize: 18, flexShrink: 0 }}>{step.icon}</span>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{step.title}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>{step.desc}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="card" style={{ background: 'var(--accent-cyan-dim)', borderColor: 'rgba(0,212,255,0.2)' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent-cyan)', letterSpacing: '1.5px', marginBottom: 8 }}>
              TIPS FOR FASTER RESOLUTION
            </div>
            {['Be specific about the issue', 'Include error messages verbatim', 'Mention affected systems', 'State the business impact'].map((tip, i) => (
              <div key={i} style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 5, paddingLeft: 12, position: 'relative' }}>
                <span style={{ position: 'absolute', left: 0, color: 'var(--accent-cyan)' }}>›</span>
                {tip}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const FeedbackSection = ({ ticketId }) => {
  const [feedback, setFeedback] = useState(null);
  const { submitFeedback } = require('../utils/api');

  const handleFeedback = async (helpful) => {
    try {
      await submitFeedback(ticketId, { helpful });
      setFeedback(helpful);
    } catch { }
  };

  if (feedback !== null) {
    return <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
      Thanks for your feedback! {feedback ? '👍' : '👎'}
    </div>;
  }

  return (
    <div className="feedback-btns">
      <button className="feedback-btn" onClick={() => handleFeedback(true)}>👍 Yes, helpful</button>
      <button className="feedback-btn" onClick={() => handleFeedback(false)}>👎 Not helpful</button>
    </div>
  );
};

export default NewTicketPage;
