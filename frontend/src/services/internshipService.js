import api from '../api/api';

class InternshipService {
  // Submit application (public) - supports FormData for file upload
  async submitApplication(data) {
    try {
      // If data is FormData (file upload), send directly
      if (data instanceof FormData) {
        const response = await api.post('/internships/apply', data, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        return response.data;
      }

      // Otherwise send as JSON (backwards compatibility)
      const payload = {
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        institution: data.institution,
        fieldOfStudy: data.fieldOfStudy,
        level: data.level,
        address: data.address,
        internshipType: data.internshipType,
        period: data.period,
        coverLetter: data.coverLetter,
        skills: data.skills,
        portfolioUrl: data.portfolioUrl,
      };

      const response = await api.post('/internships/apply', payload);
      return response.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to submit application';
      throw new Error(msg);
    }
  }

  // Get all applications with filters (admin only)
  async getAllApplications({
    page = 1,
    limit = 10,
    search = '',
    status = '',
    internshipType = '',
    period = '',
    isShortlisted = '',
    isContacted = '',
  } = {}) {
    try {
      const params = { page, limit };
      if (search) params.search = search;
      if (status) params.status = status;
      if (internshipType) params.internshipType = internshipType;
      if (period) params.period = period;
      if (isShortlisted) params.isShortlisted = isShortlisted;
      if (isContacted) params.isContacted = isContacted;

      const response = await api.get('/internships', { params });
      return response.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to fetch applications';
      throw new Error(msg);
    }
  }

  // Get internship tracks (public, active only) — used by the apply form
  async getTracks() {
    try {
      const response = await api.get('/internships/tracks');
      return response.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to fetch internship tracks';
      throw new Error(msg);
    }
  }

  // Get all internship tracks including inactive ones (admin only)
  async getAllTracksAdmin() {
    try {
      const response = await api.get('/internships/tracks/all');
      return response.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to fetch internship tracks';
      throw new Error(msg);
    }
  }

  async createTrack(data) {
    try {
      const response = await api.post('/internships/tracks', data);
      return response.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to create track';
      throw new Error(msg);
    }
  }

  async updateTrack(id, data) {
    try {
      const response = await api.put(`/internships/tracks/${id}`, data);
      return response.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to update track';
      throw new Error(msg);
    }
  }

  async deleteTrack(id) {
    try {
      const response = await api.delete(`/internships/tracks/${id}`);
      return response.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to delete track';
      throw new Error(msg);
    }
  }

  // Get shortlisted applications
  async getShortlistedApplications(limit = 10) {
    try {
      const response = await api.get('/internships/shortlisted', { params: { limit } });
      return response.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to fetch shortlisted applications';
      throw new Error(msg);
    }
  }

  // Get application statistics
  async getApplicationStats() {
    try {
      const response = await api.get('/internships/stats');
      return response.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to fetch application stats';
      throw new Error(msg);
    }
  }

  // Get one application by ID
  async getApplicationById(id) {
    try {
      const response = await api.get(`/internships/${id}`);
      return response.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to fetch application';
      throw new Error(msg);
    }
  }

  async getAdmittedInterns(params = {}) {
    try {
      const response = await api.get('/internships', {
        params: {
          page: params.page || 1,
          limit: params.limit || 20,
          search: params.search || '',
          status: 'ACCEPTED',
          ...(params.employmentStatus ? { employmentStatus: params.employmentStatus } : {}),
        },
      });
      return response.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to fetch admitted interns';
      throw new Error(msg);
    }
  }

  // Update application
  async updateApplication(id, data) {
    try {
      const response = await api.put(`/internships/${id}`, data);
      return response.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to update application';
      throw new Error(msg);
    }
  }

  // Update application status
  async updateApplicationStatus(id, status) {
    try {
      const response = await api.patch(`/internships/${id}/status`, { status });
      return response.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to update application status';
      throw new Error(msg);
    }
  }

  // Review application
  async reviewApplication(id, reviewData) {
    try {
      const response = await api.post(`/internships/${id}/review`, reviewData);
      return response.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to review application';
      throw new Error(msg);
    }
  }

  // Toggle shortlist
  async toggleShortlist(id) {
    try {
      const response = await api.patch(`/internships/${id}/shortlist`);
      return response.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to toggle shortlist';
      throw new Error(msg);
    }
  }

  // Mark as contacted
  async markAsContacted(id) {
    try {
      const response = await api.patch(`/internships/${id}/contacted`);
      return response.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to mark as contacted';
      throw new Error(msg);
    }
  }

  // Bulk update status
  async bulkUpdateStatus(ids, status) {
    try {
      const response = await api.patch('/internships/bulk/status', { ids, status });
      return response.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to bulk update status';
      throw new Error(msg);
    }
  }

  // Delete application
  async deleteApplication(id) {
    try {
      const response = await api.delete(`/internships/${id}`);
      return response.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to delete application';
      throw new Error(msg);
    }
  }

  async transitionToFullTimeEmployee(id, employeeType = 'FULL_TIME') {
    try {
      const response = await api.post(`/internships/${id}/convert-to-employee`, { employeeType });
      return response.data;
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to convert intern to employee';
      throw new Error(msg);
    }
  }

  async convertToEmployee(id, employeeType = 'FULL_TIME') {
    return this.transitionToFullTimeEmployee(id, employeeType);
  }
}

const internshipService = new InternshipService();
export default internshipService;

export const {
  submitApplication,
  getAllApplications,
  getTracks,
  getAllTracksAdmin,
  createTrack,
  updateTrack,
  deleteTrack,
  getShortlistedApplications,
  getApplicationStats,
  getApplicationById,
  getAdmittedInterns,
  updateApplication,
  updateApplicationStatus,
  reviewApplication,
  toggleShortlist,
  markAsContacted,
  bulkUpdateStatus,
  deleteApplication,
  transitionToFullTimeEmployee,
  convertToEmployee,
} = internshipService;
