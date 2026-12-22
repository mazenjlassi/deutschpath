import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isAuthAttempt = url.startsWith('/auth/login') || url.startsWith('/auth/register') || url.startsWith('/auth/me');

    if (status === 401 && !isAuthAttempt && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('deutschpath:unauthorized'));
    }

    return Promise.reject(error);
  },
);

export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error?.response?.data?.error?.message || fallback;
}

export function getApiFieldErrors(error) {
  const details = error?.response?.data?.error?.details;
  if (!Array.isArray(details)) return {};

  return details.reduce((accumulator, detail) => {
    if (detail?.path) accumulator[detail.path] = detail.message;
    return accumulator;
  }, {});
}

export default api;
