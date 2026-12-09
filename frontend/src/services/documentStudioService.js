import api from '../api/api';

class DocumentStudioService {
  async getTemplates() {
    const res = await api.get('/document-studio/templates');
    return res.data;
  }

  async getTemplate(id) {
    const res = await api.get(`/document-studio/templates/${id}`);
    return res.data;
  }

  async createTemplate(body) {
    const res = await api.post('/document-studio/templates', body);
    return res.data;
  }

  async updateTemplate(id, body) {
    const res = await api.put(`/document-studio/templates/${id}`, body);
    return res.data;
  }

  async deleteTemplate(id) {
    const res = await api.delete(`/document-studio/templates/${id}`);
    return res.data;
  }

  async getDocuments(page = 1, limit = 20, search = '') {
    const res = await api.get('/document-studio/documents', { params: { page, limit, search } });
    return res.data;
  }

  async getDocument(id) {
    const res = await api.get(`/document-studio/documents/${id}`);
    return res.data;
  }

  async createDocument(body) {
    const res = await api.post('/document-studio/documents', body);
    return res.data;
  }

  async updateDocument(id, body) {
    const res = await api.put(`/document-studio/documents/${id}`, body);
    return res.data;
  }

  async deleteDocument(id) {
    const res = await api.delete(`/document-studio/documents/${id}`);
    return res.data;
  }

  async renderPreviewPdf(name, data) {
    const res = await api.post('/document-studio/render-preview', { name, data }, { responseType: 'blob' });
    return res.data;
  }

  async generatePdf(id) {
    const res = await api.post(`/document-studio/documents/${id}/pdf`);
    return res.data;
  }

  async sendEmail(id, body) {
    const res = await api.post(`/document-studio/documents/${id}/send-email`, body);
    return res.data;
  }
}

export default new DocumentStudioService();
