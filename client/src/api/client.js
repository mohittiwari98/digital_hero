const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include', // sends/receives the httpOnly auth cookie
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(data.error || 'Request failed');
    err.fieldErrors = data.fieldErrors;
    err.status = res.status;
    throw err;
  }

  return data;
}

export const api = {
  submitLead: (payload) =>
    request('/api/leads', { method: 'POST', body: JSON.stringify(payload) }),

  login: (username, password) =>
    request('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),

  logout: () => request('/api/auth/logout', { method: 'POST' }),

  me: () => request('/api/auth/me'),

  getLeads: ({ search = '', status = '', page = 1 } = {}) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (status) params.set('status', status);
    params.set('page', page);
    return request(`/api/leads?${params.toString()}`);
  },

  updateStatus: (id, status) =>
    request(`/api/leads/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
};
