import React, { useState, useEffect } from 'react';
import { X, Clock, User, MessageSquare, AlertTriangle, CheckCircle, RefreshCw } from 'lucide-react';
import {
  getTicket, updateTicketStatus, assignTicket, addNote, submitFeedback, getEmployees
} from '../utils/api';
import {
  getSeverityBadge, getStatusBadge, getSentimentClass, formatDate, timeAgo, getInitials, STATUSES
} from '../utils/helpers';
import { useToast } from '../hooks/useToast';

const TicketDetail = ({ ticketId, onClose, onUpdate }) => {
  const toast = useToast();
  const [ticket, setTicket] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [noteText, setNoteText] = useState('');
  const [noteType, setNoteType] = useState('internal');
  const [submittingNote, setSubmittingNote] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [selectedAssignee, setSelectedAssignee] = useState('');
  const [feedback, setFeedback] = useState(null);

  const load = async () => {
    try {
      const [t, emps] = await Promise.all([getTicket(ticketId), getEmployees()]);
      setTicket(t);
      setEmployees(emps);
      if (t.auto_resolve_helpful !== null && t.auto_resolve_helpful !== undefined) {
        setFeedback(t.auto_resolve_helpful);
      }
    } catch (e) {
      toast.error('Failed to load ticket');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [ticketId]);

  const handleStatusUpdate = async (newStatus) => {
    setUpdatingStatus(true);
    try {
      await updateTicketStatus(ticket.id, { status: newStatus, actor: 'Agent' });
      toast.success(`Status updated to ${newStatus}`);
      await load();
      onUpdate && onUpdate();
    } catch { toast.error('Failed to update status'); }
    finally { setUpdatingStatus(false); }
  };

  const handleAssign = async () => {
    if (!selectedAssignee) return;
    try {
      const emp = employees.find(e => e.id === parseInt(selectedAssignee));
      await assignTicket(ticket.id, {
        assignee_id: parseInt(selectedAssignee),
        department: emp?.department,
        actor: 'Admin'
      });
      toast.success(`Assigned to ${emp?.name}`);
      await load();
      onUpdate && onUpdate();
    } catch { toast.error('Failed to assign ticket'); }
  };

  const handleAddNote = async () => {
    if (!noteText.trim()) return;
    setSubmittingNote(true);
    try {
      await addNote(ticket.id, { author: 'Agent', content: noteText, note_type: noteType });
      setNoteText('');
      toast.success('Note added');
      await load();
    } catch { toast.error('Failed to add note'); }
    finally { setSubmittingNote(false); }
  };

  const handleFeedback = async (helpful) => {
    try {
      await submitFeedback(ticket.id, { helpful });
      setFeedback(helpful);
      toast.success('Feedback recorded');
    } catch { toast.error('Failed to submit feedback'); }
  };

  const getSeverityColor = (sev) => {
    const map = { Critical: 'var(--accent-red)', High: 'var(--accent-orange)', Medium: 'var(--accent-yellow)', Low: 'var(--accent-green)' };
    return map[sev] || 'var(--text-secondary)';
  };

  if (loading) return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
        <div className="loading"><div className="spinner" /> Loading ticket...</div>
      </div>
    </div>
  );

  if (!ticket) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>#{ticket.id}</span>
              <span className={`badge ${getSeverityBadge(ticket.severity)}`}>{ticket.severity}</span>
              <span className={`badge ${getStatusBadge(ticket.status)}`}>{ticket.status}</span>
              {ticket.escalated && <span className="badge" style={{ background: 'var(--accent-red-dim)', color: 'var(--accent-red)', border: '1px solid rgba(255,23,68,0.3)' }}>⚠ Escalated</span>}
              {ticket.resolution_path === 'auto-resolve' && <span className="badge badge-autoresolved">🤖 Auto</span>}
            </div>
            <div className="modal-title" style={{ fontSize: 15 }}>{ticket.title}</div>
          </div>
          <button className="btn-icon" onClick={onClose}><X size={14} /></button>
        </div>

        {/* Tabs */}
        <div style={{ padding: '0 22px', borderBottom: '1px solid var(--border)' }}>
          <div className="tabs" style={{ marginBottom: 0, borderBottom: 'none' }}>
            {['overview', 'notes', 'timeline', 'manage'].map(tab => (
              <button key={tab} className={`tab ${activeTab === tab ? 'active' : ''}`}
                onClick={() => setActiveTab(tab)}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                {tab === 'notes' && ticket.notes?.length > 0 && (
                  <span style={{ marginLeft: 4, background: 'var(--bg-hover)', borderRadius: 10, padding: '0 5px', fontSize: 9, fontFamily: 'var(--font-mono)' }}>
                    {ticket.notes.length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="modal-body" style={{ padding: '20px 22px' }}>

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div>
              {/* AI Panel */}
              <div className="ai-panel">
                <div className="ai-panel-header">
                  <span className="ai-panel-tag">⚡ AI ANALYSIS</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>
                    {ticket.confidence_score}% confidence
                  </span>
                </div>
                <div className="ai-grid">
                  {[
                    { label: 'Category', value: ticket.category },
                    { label: 'Severity', value: ticket.severity, color: getSeverityColor(ticket.severity) },
                    { label: 'Sentiment', value: ticket.sentiment },
                    { label: 'Est. Time', value: ticket.estimated_resolution_hours ? `${ticket.estimated_resolution_hours}h` : '—' },
                    { label: 'Department', value: ticket.department || '—' },
                    { label: 'Route', value: ticket.resolution_path === 'auto-resolve' ? '🤖 Auto' : '👤 Assign' },
                  ].map(item => (
                    <div className="ai-item" key={item.label}>
                      <div className="ai-item-label">{item.label}</div>
                      <div className="ai-item-value" style={item.color ? { color: item.color } : {}}>{item.value || '—'}</div>
                    </div>
                  ))}
                </div>
                {ticket.ai_summary && (
                  <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid rgba(0,212,255,0.1)' }}>
                    <div className="ai-item-label" style={{ marginBottom: 4 }}>AI SUMMARY</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{ticket.ai_summary}</div>
                  </div>
                )}
              </div>

              {/* Original ticket */}
              <div className="card" style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: 13 }}>{ticket.submitter_name}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>{ticket.submitter_email}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className={`sentiment-dot ${getSentimentClass(ticket.sentiment)}`} />
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>{timeAgo(ticket.created_at)}</span>
                  </div>
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                  {ticket.description}
                </div>
              </div>

              {/* Auto-resolve response */}
              {ticket.resolution_path === 'auto-resolve' && ticket.ai_response && (
                <div className="card">
                  <div className="card-header">
                    <span className="card-title">🤖 AI Auto-Response</span>
                  </div>
                  <div className="auto-response">{ticket.ai_response}</div>
                  <div style={{ marginTop: 12 }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', letterSpacing: '1.5px', marginBottom: 8 }}>WAS THIS HELPFUL?</div>
                    {feedback !== null ? (
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
                        Feedback recorded: {feedback ? '👍 Helpful' : '👎 Not helpful'}
                      </div>
                    ) : (
                      <div className="feedback-btns">
                        <button className="feedback-btn" onClick={() => handleFeedback(true)}>👍 Yes, helpful</button>
                        <button className="feedback-btn" onClick={() => handleFeedback(false)}>👎 Not helpful</button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Assignee */}
              {ticket.assignee && (
                <div className="card" style={{ marginTop: 14 }}>
                  <div className="card-header"><span className="card-title">👤 Assigned To</span></div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="emp-avatar">{getInitials(ticket.assignee.name)}</div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-primary)' }}>{ticket.assignee.name}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>
                        {ticket.assignee.role} · {ticket.assignee.department} · {ticket.assignee.email}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* NOTES TAB */}
          {activeTab === 'notes' && (
            <div>
              <div className="scroll-panel" style={{ marginBottom: 16 }}>
                {ticket.notes?.length === 0 && (
                  <div className="empty">
                    <div className="empty-title">No notes yet</div>
                    <div className="empty-text">Add an internal note or request more info from the user</div>
                  </div>
                )}
                {ticket.notes?.map(note => (
                  <div key={note.id} style={{
                    background: note.note_type === 'info_request' ? 'rgba(255,214,0,0.05)' : 'var(--bg-secondary)',
                    border: `1px solid ${note.note_type === 'info_request' ? 'rgba(255,214,0,0.2)' : 'var(--border)'}`,
                    borderRadius: 'var(--radius)', padding: '12px 14px', marginBottom: 10
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--text-primary)' }}>
                        {note.author}
                        {note.note_type === 'info_request' && (
                          <span style={{ marginLeft: 8, fontSize: 9, fontFamily: 'var(--font-mono)', color: 'var(--accent-yellow)', background: 'rgba(255,214,0,0.1)', padding: '1px 6px', borderRadius: 3 }}>
                            INFO REQUEST
                          </span>
                        )}
                      </div>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)' }}>{timeAgo(note.created_at)}</span>
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{note.content}</div>
                  </div>
                ))}
              </div>
              {/* Add note */}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                  <button className={`btn btn-sm ${noteType === 'internal' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setNoteType('internal')}>Internal Note</button>
                  <button className={`btn btn-sm ${noteType === 'info_request' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setNoteType('info_request')}>Request Info</button>
                </div>
                <textarea className="form-textarea" value={noteText} onChange={e => setNoteText(e.target.value)}
                  placeholder={noteType === 'info_request' ? 'What info do you need from the submitter?' : 'Add an internal note...'}
                  style={{ minHeight: 80, marginBottom: 8 }} />
                <button className="btn btn-primary btn-sm" onClick={handleAddNote} disabled={submittingNote || !noteText.trim()}>
                  {submittingNote ? 'Adding...' : 'Add Note'}
                </button>
              </div>
            </div>
          )}

          {/* TIMELINE TAB */}
          {activeTab === 'timeline' && (
            <div className="scroll-panel">
              {ticket.history?.length === 0 ? (
                <div className="empty"><div className="empty-title">No history yet</div></div>
              ) : (
                <div className="timeline">
                  {[...ticket.history].reverse().map((h, i) => (
                    <div className="timeline-item" key={h.id}>
                      <div className="timeline-dot">
                        {h.action.includes('Created') ? '🎫' :
                          h.action.includes('Resolved') ? '✅' :
                          h.action.includes('Assign') ? '👤' :
                          h.action.includes('Escalat') ? '⚠' :
                          h.action.includes('Note') ? '📝' :
                          h.action.includes('Status') ? '🔄' : '📌'}
                      </div>
                      <div className="timeline-content">
                        <div className="timeline-action">{h.action}</div>
                        <div className="timeline-details">by {h.actor}{h.details ? ` — ${h.details}` : ''}</div>
                      </div>
                      <div className="timeline-time">{timeAgo(h.created_at)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MANAGE TAB */}
          {activeTab === 'manage' && (
            <div>
              <div className="grid-2" style={{ marginBottom: 16 }}>
                <div className="card">
                  <div className="card-title" style={{ marginBottom: 12 }}>Update Status</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {STATUSES.map(s => (
                      <button key={s}
                        className={`btn btn-sm ${ticket.status === s ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => handleStatusUpdate(s)}
                        disabled={updatingStatus || ticket.status === s}
                        style={{ justifyContent: 'flex-start' }}>
                        {ticket.status === s && '✓ '}{s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="card">
                  <div className="card-title" style={{ marginBottom: 12 }}>Reassign</div>
                  <div className="form-group">
                    <label className="form-label">Assign To</label>
                    <select className="form-select" value={selectedAssignee}
                      onChange={e => setSelectedAssignee(e.target.value)}>
                      <option value="">Select employee...</option>
                      {employees.filter(e => e.is_active && e.availability_status !== 'On Leave').map(e => (
                        <option key={e.id} value={e.id}>
                          {e.name} ({e.department}) — {e.open_ticket_count} open
                        </option>
                      ))}
                    </select>
                  </div>
                  <button className="btn btn-primary btn-sm" onClick={handleAssign} disabled={!selectedAssignee}>
                    Assign Ticket
                  </button>
                </div>
              </div>

              <div className="card">
                <div className="card-title" style={{ marginBottom: 10 }}>Ticket Info</div>
                {[
                  ['Created', formatDate(ticket.created_at)],
                  ['Updated', formatDate(ticket.updated_at)],
                  ['Resolved', ticket.resolved_at ? formatDate(ticket.resolved_at) : '—'],
                  ['Ticket ID', `#${ticket.id}`],
                  ['Submitter', `${ticket.submitter_name} <${ticket.submitter_email}>`],
                ].map(([label, value]) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>{label}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-secondary)' }}>{value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TicketDetail;
