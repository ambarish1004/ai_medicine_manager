import api from './apiClient.js';

export const getMedicines = async () => {
  const response = await api.get('/medicines');
  return response.data?.data || [];
};

export const addMedicine = async (medicine) => {
  const response = await api.post('/medicines', medicine);
  return response.data?.data;
};

export const logDoseTaken = async (medicineId, logPayload) => {
  const response = await api.post(`/medicines/${medicineId}/log`, logPayload);
  return response.data?.data;
};
