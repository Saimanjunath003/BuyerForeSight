import { formatDistanceToNow, format } from 'date-fns';

export const getSeverityBadge = (severity) => {
  if (!severity) return null;
  return `badge-${severity.toLowerCase()}`;
};

export const getStatusBadge = (status) => {
  if (!status) return 'badge-new';
  const map = {
    'New': 'badge-new',
    'Assigned': 'badge-assigned',
    'In Progress': 'badge-inprogress',
    'Pending Info': 'badge-pendinginfo',
    'Resolved': 'badge-resolved',
    'Closed': 'badge-closed',
  };
  return map[status] || 'badge-new';
};

export const getSentimentClass = (sentiment) => {
  const map = {
    'Frustrated': 'sentiment-frustrated',
    'Neutral': 'sentiment-neutral',
    'Polite': 'sentiment-polite',
  };
  return map[sentiment] || 'sentiment-neutral';
};

export const getStatusColor = (status) => {
  const map = {
    'New': 'var(--accent-purple)',
    'Assigned': 'var(--accent-cyan)',
    'In Progress': 'var(--accent-orange)',
    'Pending Info': 'var(--accent-yellow)',
    'Resolved': 'var(--accent-green)',
    'Closed': 'var(--text-muted)',
  };
  return map[status] || 'var(--accent-purple)';
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  try {
    return format(new Date(dateStr), 'MMM d, yyyy HH:mm');
  } catch { return dateStr; }
};

export const timeAgo = (dateStr) => {
  if (!dateStr) return '—';
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true });
  } catch { return dateStr; }
};

export const getInitials = (name) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

export const getCategoryIcon = (category) => {
  const map = {
    'Billing': '💳',
    'Bug': '🐛',
    'Access': '🔑',
    'HR': '👥',
    'Server': '🖥️',
    'DB': '🗄️',
    'Feature': '✨',
    'Other': '📌',
  };
  return map[category] || '📌';
};

export const DEPARTMENTS = ['Engineering', 'DevOps', 'Finance', 'HR', 'IT', 'Product', 'Marketing', 'Legal'];
export const STATUSES = ['New', 'Assigned', 'In Progress', 'Pending Info', 'Resolved', 'Closed'];
export const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
export const CATEGORIES = ['Billing', 'Bug', 'Access', 'HR', 'Server', 'DB', 'Feature', 'Other'];
export const AVAILABILITY_STATUSES = ['Available', 'Busy', 'On Leave'];

export const SKILL_SUGGESTIONS = [
  'Python', 'JavaScript', 'React', 'Node.js', 'Database', 'SQL', 'API', 'Backend',
  'Frontend', 'DevOps', 'Docker', 'CI/CD', 'Server', 'Networking', 'Access', 'Windows',
  'Linux', 'Billing', 'Payroll', 'Accounting', 'Reimbursement', 'HR', 'Leave', 'Onboarding',
  'Policy', 'Feature', 'Product', 'UX', 'Marketing', 'Content', 'Legal', 'Compliance',
  'GDPR', 'Contracts', 'Infrastructure', 'Performance', 'Data', 'Bug', 'Troubleshooting',
];
