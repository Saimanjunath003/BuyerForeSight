import axios from 'axios';

// On Vercel: both frontend and API are on the same domain, so use relative /api/
// Locally: use localhost:8000
const API_BASE = process.env.REACT_APP_API_URL || '';

const api = axios.create({ baseURL: API_BASE });

// Tickets
export const getTickets = (params) => api.get('/api/tickets', { params }).then(r => r.data);
export const getTicket = (id) => api.get(`/api/tickets/${id}`).then(r => r.data);
export const createTicket = (data) => api.post('/api/tickets', data).then(r => r.data);
export const updateTicketStatus = (id, data) => api.put(`/api/tickets/${id}/status`, data).then(r => r.data);
export const assignTicket = (id, data) => api.put(`/api/tickets/${id}/assign`, data).then(r => r.data);
export const addNote = (id, data) => api.post(`/api/tickets/${id}/notes`, data).then(r => r.data);
export const submitFeedback = (id, data) => api.post(`/api/tickets/${id}/feedback`, data).then(r => r.data);
export const checkEscalations = () => api.post('/api/tickets/escalate-check').then(r => r.data);

// Employees
export const getEmployees = (params) => api.get('/api/employees', { params }).then(r => r.data);
export const getEmployee = (id) => api.get(`/api/employees/${id}`).then(r => r.data);
export const createEmployee = (data) => api.post('/api/employees', data).then(r => r.data);
export const updateEmployee = (id, data) => api.put(`/api/employees/${id}`, data).then(r => r.data);
export const deactivateEmployee = (id) => api.delete(`/api/employees/${id}`).then(r => r.data);

// Analytics
export const getAnalytics = () => api.get('/api/analytics').then(r => r.data);
