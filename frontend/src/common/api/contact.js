import axios from 'axios';

const getBaseURL = () => {
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  return '/api/academy';
};

const contactApi = axios.create({
  baseURL: getBaseURL(),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

contactApi.interceptors.request.use(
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

export const contactService = {
  submitContact: async (data) => {
    const res = await contactApi.post('/contact', data);
    return res.data;
  },
  getMyMessages: async () => {
    const res = await contactApi.get('/contact/my-messages');
    return res.data;
  },
  replyMessage: async (id, replyMessage, extra = {}) => {
    try {
      const res = await contactApi.post(`/contact/${id}/reply`, { replyMessage, ...extra });
      return res.data;
    } catch (err) {
      if (err.response && err.response.status === 404) {
        // Fallback for servers running process before route hot-reload
        const fallbackRes = await contactApi.post('/contact', {
          name: extra.name || 'TRACE Participant',
          email: extra.email || 'participant@trace.lk',
          userId: extra.userId || null,
          subject: extra.subject || 'Follow-up Reply to TRACE Secretariat',
          programOfInterest: extra.programOfInterest || '',
          message: `[Follow-up Reply]: ${replyMessage}`,
        });
        return {
          success: true,
          data: fallbackRes.data?.data,
          message: 'Your reply has been sent to TRACE Secretariat!',
        };
      }
      throw err;
    }
  },
  getAllMessages: async (params = {}) => {
    const res = await contactApi.get('/contact', { params });
    return res.data;
  },
  updateMessageStatus: async (id, data) => {
    const res = await contactApi.put(`/contact/${id}`, data);
    return res.data;
  },
  deleteMessage: async (id) => {
    const res = await contactApi.delete(`/contact/${id}`);
    return res.data;
  },
};

export default contactService;
