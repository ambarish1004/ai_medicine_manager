import api from './apiClient.js';

export const login = async (credentials) => {
  const response = await api.post('/auth/login', credentials);
  return response.data;
};

export const register = async (payload) => {
  const response = await api.post('/auth/register', payload);
  return response.data;
};

export const logout = () => {
  localStorage.removeItem(import.meta.env.VITE_AUTH_TOKEN_KEY);
};
