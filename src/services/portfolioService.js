import { api } from './api';

function buildPortfolioPayload(fields = {}) {
  const hasFile = fields.ficheiro instanceof File;
  if (hasFile) {
    const formData = new FormData();
    Object.entries(fields).forEach(([k, v]) => {
      if (v === undefined || v === null) return;
      if (k === 'ficheiro') {
        formData.append('ficheiro', v);
      } else if (Array.isArray(v)) {
        formData.append(k, v.join(', '));
      } else {
        formData.append(k, String(v));
      }
    });
    return { isFormData: true, body: formData };
  }
  return { isFormData: false, body: fields };
}

export const portfolioService = {
  async getByUserId(userId) {
    try {
      const res = await api.get(`/portfolio/user/${userId}`);
      return res.dados || [];
    } catch (error) {
      console.error('[portfolioService.getByUserId error]', error.message);
      return [];
    }
  },

  async addItem(payload) {
    try {
      const built = buildPortfolioPayload(payload);
      const res = built.isFormData
        ? await api.upload('/portfolio', built.body)
        : await api.post('/portfolio', built.body);
      return res.dados;
    } catch (error) {
      console.error('[portfolioService.addItem error]', error.message);
      throw error;
    }
  },

  async updateItem(id, payload) {
    try {
      const built = buildPortfolioPayload(payload);
      if (built.isFormData) {
        const res = await api.request(`/portfolio/${id}`, {
          method: 'PUT',
          body: built.body,
        });
        return res.dados;
      }
      const res = await api.put(`/portfolio/${id}`, built.body);
      return res.dados;
    } catch (error) {
      console.error('[portfolioService.updateItem error]', error.message);
      throw error;
    }
  },

  async deleteItem(id) {
    try {
      const res = await api.delete(`/portfolio/${id}`);
      return !!res.sucesso;
    } catch (error) {
      console.error('[portfolioService.deleteItem error]', error.message);
      return false;
    }
  },

  async getMyAcademicCv() {
    try {
      const res = await api.get('/profile/academic-cv');
      return res.dados || null;
    } catch (error) {
      console.error('[portfolioService.getMyAcademicCv error]', error.message);
      return null;
    }
  },

  async updateMyAcademicCv(payload) {
    const res = await api.put('/profile/academic-cv', payload);
    return res.dados;
  },

  async getPublicAcademicCv(token) {
    const res = await api.get(`/profile/academic-cv/public/${encodeURIComponent(token)}`);
    return res.dados || null;
  },
};

export default portfolioService;
