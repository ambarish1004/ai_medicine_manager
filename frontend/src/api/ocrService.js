import api from './apiClient.js';

export const uploadPrescriptionImage = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await api.post('/ocr/parse', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return response.data;
};

export const savePrescriptionEntities = async (entities) => {
  const response = await api.post('/prescriptions', { medicines: entities });
  return response.data;
};
