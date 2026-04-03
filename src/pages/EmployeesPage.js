import React, { useState, useEffect } from 'react';
import { Plus, Edit2, X, Trash2, RefreshCw } from 'lucide-react';
import { getEmployees, createEmployee, updateEmployee, deactivateEmployee } from '../utils/api';
import { getInitials, DEPARTMENTS, AVAILABILITY_STATUSES, SKILL_SUGGESTIONS } from '../utils/helpers';
import { useToast } from '../hooks/useToast';

const EmployeesPage = () => {
  const toast = useToast();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [filterDept, setFilterDept] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [skillInput, setSkillInput] = useState('');

  const emptyForm = { name: '', email: '', department: '', role: '', skill_tags: [], availability_status: 'Available' };
  const [form, setForm] = useState(emptyForm);

  const load = async () => {
    setLoading(true);
    try {
      const data = await getEmployees();
      setEmployees(data);
    } catch { toast.error('Failed to load employees'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm(emptyForm); setEditing(null); setShowModal(true); };
  const openEdit = (emp) => {
    setForm({ name: emp.name, email: emp.email, department: emp.department, role: emp.role, skill_tags: emp.skill_tags || [], availability_status: emp.availability_status });
    setEditing(emp.id);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.email || !form.department || !form.role) {
      toast.error('Please fill all required fields');
      return;
    }
    try {
      if (editing) {
        await updateEmployee(editing, form);
        toast.success('Employee updated');
      } else {
        await createEmployee(form);
        toast.success('Employee added');
      }
      setShowModal(false);
      load();
    } catch { toast.error('Failed to save employee'); }
  };

  const handleDeactivate = async (id, name) => {
    if (!window.confirm(`Deactivate ${name}?`)) return;
    try {
      await deactivateEmployee(id);
      toast.success(`${name} deactivated`);
      load();
    } catch { toast.error('Failed to deactivate'); }
  };

  const addSkill = (skill) => {
    if (skill && !form.skill_tags.includes(skill)) {
      setForm(prev => ({ ...prev, skill_tags: [...prev.skill_tags, skill] }));
    }
    setSkillInput('');
  };

  const removeSkill = (skill) => setForm(prev => ({ ...prev, skill_tags: prev.skill_tags.filter(s => s !== skill) }));

  const filtered = employees.filter(e => {
    if (filterDept && e.department !== filterDept) return false;
    if (filterStatus && e.availability_status !== filterStatus) return false;
    return true;
  });

  const statusDotClass = (s) => {
    if (s === 'Available') return 'status-available';
    if (s === 'Busy') return 'status-busy';
    return 'status-on-leave';
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Employee Directory</div>
          <div className="page-subtitle">{employees.filter(e => e.is_active).length} active employees</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary" onClick={load}><RefreshCw size={13} /></button>
          <button className="btn btn-primary" onClick={openCreate}><Plus size={13} /> Add Employee</button>
        </div>
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <select className="filter-select" value={filterDept} onChange={e => setFilterDept(e.target.value)}>
          <option value="">All Departments</option>
          {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select className="filter-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">All Statuses</option>
          {AVAILABILITY_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', alignSelf: 'center' }}>
          {filtered.length} results
        </span>
      </div>

      {loading ? (
        <div className="loading"><div className="spinner" /> Loading directory...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
          {filtered.map(emp => (
            <div key={emp.id} className="emp-card" style={{ opacity: emp.is_active ? 1 : 0.5 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="emp-avatar">{getInitials(emp.name)}</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-primary)' }}>{emp.name}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>{emp.role}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {emp.is_active && (
                    <>
                      <button className="btn-icon" onClick={() => openEdit(emp)} title="Edit"><Edit2 size={11} /></button>
                      <button className="btn-icon" onClick={() => handleDeactivate(emp.id, emp.name)} title="Deactivate"><Trash2 size={11} /></button>
                    </>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent-cyan)' }}>{emp.department}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span className={`status-dot ${statusDotClass(emp.availability_status)}`} />
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>{emp.availability_status}</span>
                </div>
              </div>

              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>{emp.email}</div>

              {/* Load & resolution stats */}
              <div style={{ display: 'flex', gap: 14 }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', letterSpacing: '1px', marginBottom: 2 }}>OPEN TICKETS</div>
                  <div style={{ fontWeight: 700, fontSize: 18, color: emp.open_ticket_count > 5 ? 'var(--accent-orange)' : 'var(--text-primary)', letterSpacing: '-0.5px' }}>
                    {emp.open_ticket_count}
                  </div>
                </div>
                {emp.avg_resolution_hours && (
                  <div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', letterSpacing: '1px', marginBottom: 2 }}>AVG RESOLUTION</div>
                    <div style={{ fontWeight: 700, fontSize: 18, color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>
                      {emp.avg_resolution_hours}h
                    </div>
                  </div>
                )}
              </div>

              {/* Skills */}
              {emp.skill_tags?.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {emp.skill_tags.slice(0, 5).map(tag => (
                    <span key={tag} className="tag">{tag}</span>
                  ))}
                  {emp.skill_tags.length > 5 && (
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', alignSelf: 'center' }}>+{emp.skill_tags.length - 5}</span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editing ? 'Edit Employee' : 'Add Employee'}</span>
              <button className="btn-icon" onClick={() => setShowModal(false)}><X size={13} /></button>
            </div>
            <div className="modal-body">
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input className="form-input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="John Doe" />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input className="form-input" type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="john@company.com" />
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Department *</label>
                  <select className="form-select" value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))}>
                    <option value="">Select...</option>
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <input className="form-input" value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))} placeholder="Senior Engineer" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Availability Status</label>
                <select className="form-select" value={form.availability_status} onChange={e => setForm(p => ({ ...p, availability_status: e.target.value }))}>
                  {AVAILABILITY_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Skills</label>
                <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                  <input className="form-input" value={skillInput} onChange={e => setSkillInput(e.target.value)}
                    placeholder="Type a skill and press Enter"
                    onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill(skillInput))}
                    style={{ flex: 1 }} />
                  <button className="btn btn-secondary btn-sm" onClick={() => addSkill(skillInput)}>Add</button>
                </div>
                {/* Suggested skills */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}>
                  {SKILL_SUGGESTIONS.filter(s => !form.skill_tags.includes(s)).slice(0, 12).map(s => (
                    <button key={s} className="tag" style={{ cursor: 'pointer', background: 'var(--bg-secondary)' }} onClick={() => addSkill(s)}>+ {s}</button>
                  ))}
                </div>
                {form.skill_tags.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {form.skill_tags.map(tag => (
                      <div key={tag} style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'var(--accent-cyan-dim)', border: '1px solid rgba(0,212,255,0.2)', borderRadius: 4, padding: '2px 6px' }}>
                        <span style={{ fontFamily: 'var(--font-code)', fontSize: 11, color: 'var(--accent-cyan)' }}>{tag}</span>
                        <button onClick={() => removeSkill(tag)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-cyan)', padding: 0, lineHeight: 1 }}>×</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>{editing ? 'Save Changes' : 'Add Employee'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeesPage;
