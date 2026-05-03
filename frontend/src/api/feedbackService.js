import api from './apiClient.js';

export const submitFeedback = async (payload) => {
  const response = await api.post('/feedback', payload);
  return response.data?.data;
};
