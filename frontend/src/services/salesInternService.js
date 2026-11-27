import api from '../api/api';

const wrap = async (request, fallback) => {
  try {
    const response = await request();
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || error.message || fallback);
  }
};

const salesInternService = {
  getEvaluations: () => wrap(() => api.get('/sales-intern/evaluations'), 'Failed to load evaluations'),
  getEvaluation: (id) => wrap(() => api.get(`/sales-intern/evaluations/${id}`), 'Failed to load evaluation'),
  createEvaluation: (data) => wrap(() => api.post('/sales-intern/evaluations', data), 'Failed to create evaluation'),
  updateEvaluation: (id, data) => wrap(() => api.put(`/sales-intern/evaluations/${id}`, data), 'Failed to update evaluation'),
  deleteEvaluation: (id) => wrap(() => api.delete(`/sales-intern/evaluations/${id}`), 'Failed to delete evaluation'),

  addDailyActivity: (evaluationId, data) => wrap(() => api.post(`/sales-intern/evaluations/${evaluationId}/daily-activities`, data), 'Failed to add daily activity'),
  updateDailyActivity: (id, data) => wrap(() => api.put(`/sales-intern/daily-activities/${id}`, data), 'Failed to update daily activity'),
  deleteDailyActivity: (id) => wrap(() => api.delete(`/sales-intern/daily-activities/${id}`), 'Failed to delete daily activity'),

  addLead: (evaluationId, data) => wrap(() => api.post(`/sales-intern/evaluations/${evaluationId}/leads`, data), 'Failed to add lead'),
  updateLead: (id, data) => wrap(() => api.put(`/sales-intern/leads/${id}`, data), 'Failed to update lead'),
  deleteLead: (id) => wrap(() => api.delete(`/sales-intern/leads/${id}`), 'Failed to delete lead'),

  addPipelineEntry: (evaluationId, data) => wrap(() => api.post(`/sales-intern/evaluations/${evaluationId}/pipeline`, data), 'Failed to add pipeline entry'),
  updatePipelineEntry: (id, data) => wrap(() => api.put(`/sales-intern/pipeline/${id}`, data), 'Failed to update pipeline entry'),
  deletePipelineEntry: (id) => wrap(() => api.delete(`/sales-intern/pipeline/${id}`), 'Failed to delete pipeline entry'),
};

export default salesInternService;
