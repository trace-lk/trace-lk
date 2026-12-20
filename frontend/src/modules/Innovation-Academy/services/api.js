import axios from 'axios';

const getBaseURL = () => {
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  return '/api/academy';
};

const api = axios.create({
  baseURL: getBaseURL(),
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to automatically add JWT Bearer token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('trace_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData && config.headers) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle auth expiration
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      if (localStorage.getItem('trace_token')) {
        console.warn('Session expired or unauthorized. Logging out.');
      }
    }
    return Promise.reject(error);
  }
);

// API Service Methods
export const authService = {
  login: async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    return res.data;
  },
  register: async (userData) => {
    const res = await api.post('/auth/register', userData);
    return res.data;
  },
  getMe: async () => {
    const res = await api.get('/auth/me');
    return res.data;
  },
  updateProfile: async (profileData) => {
    const res = await api.put('/auth/profile', profileData);
    return res.data;
  },
  changePassword: async (passwordData) => {
    const res = await api.put('/auth/password', passwordData);
    return res.data;
  },
  forgotPassword: async (email) => {
    const res = await api.post('/auth/forgot-password', { email });
    return res.data;
  },
  verifyResetCode: async (email, code) => {
    const res = await api.post('/auth/verify-reset-code', { email, code });
    return res.data;
  },
  resetPassword: async ({ email, code, newPassword }) => {
    const res = await api.post('/auth/reset-password', { email, code, newPassword });
    return res.data;
  },
};

export const programService = {
  getPrograms: async (params = {}) => {
    const res = await api.get('/programs', { params: { _t: Date.now(), ...params } });
    return res.data;
  },
  getProgramBySlug: async (slug) => {
    const res = await api.get(`/programs/${slug}`, { params: { _t: Date.now() } });
    return res.data;
  },
  createProgram: async (data) => {
    const res = await api.post('/programs', data);
    return res.data;
  },
  updateProgram: async (id, data) => {
    const res = await api.put(`/programs/${id}`, data);
    return res.data;
  },
  deleteProgram: async (id) => {
    const res = await api.delete(`/programs/${id}`);
    return res.data;
  },
};

export const workshopService = {
  getWorkshops: async (params = {}) => {
    const res = await api.get('/workshops', { params });
    return res.data;
  },
  getWorkshopBySlug: async (slug) => {
    const res = await api.get(`/workshops/${slug}`, { params: { _t: Date.now() } });
    return res.data;
  },
  createWorkshop: async (data) => {
    const res = await api.post('/workshops', data);
    return res.data;
  },
  updateWorkshop: async (id, data) => {
    const res = await api.put(`/workshops/${id}`, data);
    return res.data;
  },
  deleteWorkshop: async (id) => {
    const res = await api.delete(`/workshops/${id}`);
    return res.data;
  },
};

export const registrationService = {
  registerProgram: async (data) => {
    const res = await api.post('/registrations', data);
    return res.data;
  },
  getMyRegistrations: async () => {
    const res = await api.get('/registrations/my');
    return res.data;
  },
  checkAccess: async (programSlug) => {
    const res = await api.get(`/registrations/check-access/${programSlug}`);
    return res.data;
  },
  getAllRegistrations: async (params = {}) => {
    const res = await api.get('/registrations', { params });
    return res.data;
  },
  updateStatus: async (id, status) => {
    const res = await api.put(`/registrations/${id}/status`, { status });
    return res.data;
  },
  deleteRegistration: async (id) => {
    const res = await api.delete(`/registrations/${id}`);
    return res.data;
  },
};

export const visitService = {
  createVisitRequest: async (data) => {
    const res = await api.post('/visits', data);
    return res.data;
  },
  getMyVisitRequests: async () => {
    const res = await api.get('/visits/my');
    return res.data;
  },
  getAllVisitRequests: async (params = {}) => {
    const res = await api.get('/visits', { params });
    return res.data;
  },
  updateVisitStatus: async (id, data) => {
    const res = await api.put(`/visits/${id}`, data);
    return res.data;
  },
};

export { contactService } from '../../../common/api/contact';

export const userService = {
  getAdminStats: async () => {
    const res = await api.get('/users/admin-stats');
    return res.data;
  },
  getParticipants: async () => {
    const res = await api.get('/users/participants');
    return res.data;
  },
  deleteParticipant: async (id) => {
    const res = await api.delete(`/users/participants/${id}`);
    return res.data;
  },
  updateParticipantRole: async (id, role) => {
    const res = await api.put(`/users/participants/${id}/role`, { role });
    return res.data;
  },
  getParticipantOverview: async () => {
    const res = await api.get('/users/participant-overview');
    return res.data;
  },
  getNotifications: async () => {
    const res = await api.get('/users/notifications');
    return res.data;
  },
  markNotificationRead: async (id) => {
    const res = await api.put(`/users/notifications/${id}/read`);
    return res.data;
  },
};

export const uploadService = {
  uploadImage: async (file, { purpose } = {}) => {
    const formData = new FormData();
    formData.append('image', file);
    const res = await api.post('/upload', formData, {
      params: purpose ? { purpose } : undefined,
      timeout: 120000,
    });
    return res.data;
  },
};

export const facilitatorService = {
  getFacilitators: async (params = {}) => {
    const res = await api.get('/facilitators', { params });
    return res.data;
  },
  createFacilitator: async (data) => {
    const res = await api.post('/facilitators', data);
    return res.data;
  },
  updateFacilitator: async (id, data) => {
    const res = await api.put(`/facilitators/${id}`, data);
    return res.data;
  },
  deleteFacilitator: async (id) => {
    const res = await api.delete(`/facilitators/${id}`);
    return res.data;
  },
};

/**
 * Extracts normalized facilitators array from either modern `facilitators`
 * or legacy `speakerName` / `speakerDescription` fields without double commas.
 */
export const getWorkshopFacilitators = (workshop) => {
  if (Array.isArray(workshop?.facilitators) && workshop.facilitators.length > 0) {
    const cleaned = workshop.facilitators
      .filter((f) => f?.name?.trim())
      .map((f, idx) => ({
        name: f.name.trim().replace(/,+\s*$/, ''),
        designation: (f.designation || '').trim(),
        role: (f.role || (idx === 0 ? 'Session Lead' : 'Facilitator')).trim(),
        avatar: f.avatar || '',
      }))
      .filter((f) => f.name.length > 0);
    if (cleaned.length > 0) return cleaned;
  }

  if (workshop?.speakerName?.trim()) {
    return workshop.speakerName
      .split(',')
      .map((n) => n.trim())
      .filter(Boolean)
      .map((name, idx) => ({
        name,
        designation: idx === 0 ? (workshop.speakerDescription || '').trim() : '',
        role: idx === 0 ? 'Session Lead' : 'Facilitator',
        avatar: idx === 0 ? workshop.speakerAvatar || '' : '',
      }));
  }

  return [];
};

export const formatFacilitatorNames = (workshop) =>
  getWorkshopFacilitators(workshop)
    .map((f) => f.name)
    .join(', ');

export default api;

