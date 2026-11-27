const BASE_URL = '/api';

const TOKEN_STORAGE_KEY = 'smart_sehar_token';

export const getStoredToken = () => localStorage.getItem(TOKEN_STORAGE_KEY);
export const setStoredToken = (token) => {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
};

async function request(endpoint, options = {}) {
  const token = getStoredToken();
  const config = {
    credentials: 'include',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  };

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, config);
  const rawText = await response.text();
  let data = {};
  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = { message: rawText };
    }
  }

  if (!response.ok) {
    const err = new Error(data.message || `API error (${response.status})`);
    err.status = response.status;
    throw err;
  }

  return data;
}

export const api = {
  // Public overview
  getPublicOverview: () => request('/public/overview'),

  // Auth
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  getMe: () => request('/auth/me'),

  // Notifications
  getNotifications: () => request('/notifications'),
  markNotificationRead: (id) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => request('/notifications/read-all', { method: 'PATCH' }),

  // Stats
  getStats: () => request('/stats'),

  // Buses
  getBuses: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/buses${query ? `?${query}` : ''}`);
  },
  getBusById: (id) => request(`/buses/${id}`),
  updateBusOccupancy: (id, payload) =>
    request(`/buses/${id}/occupancy`, { method: 'PATCH', body: payload }),
  updateBusCrowdLevel: (id, payload) =>
    request(`/buses/${id}/crowd`, { method: 'PATCH', body: payload }),
  updateBusStatus: (id, payload) =>
    request(`/buses/${id}/status`, { method: 'PATCH', body: payload }),
  stepBus: (id) => request(`/buses/${id}/step`, { method: 'POST' }),
  createBus: (payload) => request('/buses', { method: 'POST', body: payload }),
  updateBus: (id, payload) => request(`/buses/${id}`, { method: 'PUT', body: payload }),
  deleteBus: (id) => request(`/buses/${id}`, { method: 'DELETE' }),

  // Routes
  getRoutes: () => request('/routes'),
  getRouteById: (id) => request(`/routes/${id}`),
  createRoute: (payload) => request('/routes', { method: 'POST', body: payload }),
  updateRoute: (id, payload) => request(`/routes/${id}`, { method: 'PUT', body: payload }),
  deleteRoute: (id) => request(`/routes/${id}`, { method: 'DELETE' }),

  // Civic
  getSchedules: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/civic/schedules${query ? `?${query}` : ''}`);
  },
  createSchedule: (payload) => request('/civic/schedules', { method: 'POST', body: payload }),
  updateSchedule: (id, payload) => request(`/civic/schedules/${id}`, { method: 'PUT', body: payload }),
  deleteSchedule: (id) => request(`/civic/schedules/${id}`, { method: 'DELETE' }),

  getNotices: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/civic/notices${query ? `?${query}` : ''}`);
  },
  createNotice: (payload) => request('/civic/notices', { method: 'POST', body: payload }),
  updateNotice: (id, payload) => request(`/civic/notices/${id}`, { method: 'PUT', body: payload }),
  deleteNotice: (id) => request(`/civic/notices/${id}`, { method: 'DELETE' }),

  getEmergencyContacts: () => request('/civic/emergency-contacts'),

  // Complaints
  submitComplaint: (payload) => request('/complaints', { method: 'POST', body: payload }),
  getMyComplaints: () => request('/complaints/my'),
  trackComplaint: (code) => request(`/complaints/track/${encodeURIComponent(code)}`),
  getComplaints: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/complaints${query ? `?${query}` : ''}`);
  },
  updateComplaintStatus: (id, payload) =>
    request(`/complaints/${id}/status`, { method: 'PATCH', body: payload }),
  deleteComplaint: (id) => request(`/complaints/${id}`, { method: 'DELETE' }),

  // Alerts
  getActiveAlerts: () => request('/alerts/active'),
  getAllAlerts: () => request('/alerts'),
  createAlert: (payload) => request('/alerts', { method: 'POST', body: payload }),
  updateAlert: (id, payload) => request(`/alerts/${id}`, { method: 'PUT', body: payload }),
  deleteAlert: (id) => request(`/alerts/${id}`, { method: 'DELETE' }),

  // Simulation & Reset
  getSimulationStatus: () => request('/simulation/status'),
  toggleSimulation: () => request('/simulation/toggle', { method: 'POST' }),
  resetSeedData: () => request('/seed/reset', { method: 'POST' })
};
