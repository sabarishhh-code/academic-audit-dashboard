// Centralized API client for Academic Audit backend
const API_BASE = '/api';

export const api = {
  // Check backend availability
  async checkHealth() {
    try {
      const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(2000) });
      return res.ok;
    } catch {
      return false;
    }
  },

  // Authentication
  async login(emailOrRoll, password) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailOrRoll, password })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Authentication failed');
    }
    return data;
  },

  async registerStudent(userData) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Registration failed');
    }
    return data;
  },

  async getDemoCredentials() {
    try {
      const res = await fetch(`${API_BASE}/auth/demo-credentials`);
      if (res.ok) return res.json();
    } catch {
      // offline fallback
    }
    return null;
  },

  // Batches
  async getBatches() {
    const res = await fetch(`${API_BASE}/batches`);
    if (!res.ok) throw new Error('Failed to fetch batches');
    return res.json();
  },

  async saveBatch(batch) {
    const res = await fetch(`${API_BASE}/batches`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(batch)
    });
    if (!res.ok) throw new Error('Failed to save batch');
    return res.json();
  },

  async deleteBatch(batchId) {
    const res = await fetch(`${API_BASE}/batches/${batchId}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Failed to delete batch');
    return res.json();
  },

  // Students
  async getStudents(filters = {}) {
    const params = new URLSearchParams();
    if (filters.batch && filters.batch !== 'ALL') params.set('batch', filters.batch);
    if (filters.class && filters.class !== 'ALL') params.set('class', filters.class);

    const res = await fetch(`${API_BASE}/students?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch students');
    return res.json();
  },

  async getStudent(idOrRoll) {
    const res = await fetch(`${API_BASE}/students/${encodeURIComponent(idOrRoll)}`);
    if (!res.ok) throw new Error('Failed to fetch student record');
    return res.json();
  },

  async saveStudent(student) {
    const res = await fetch(`${API_BASE}/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(student)
    });
    if (!res.ok) throw new Error('Failed to save student');
    return res.json();
  },

  async deleteStudent(studentIdOrRoll) {
    const res = await fetch(`${API_BASE}/students/${encodeURIComponent(studentIdOrRoll)}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Failed to delete student');
    return res.json();
  },

  async transferStudentBatch(studentId, toBatchId, reason = 'Year Down (ATKT)', transferredBy = 'HOD / Author') {
    const res = await fetch(`${API_BASE}/students/${encodeURIComponent(studentId)}/transfer-batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toBatchId, reason, transferredBy })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to transfer student');
    return data;
  },

  async getBatchTransfers() {
    const res = await fetch(`${API_BASE}/batch-transfers`);
    if (!res.ok) throw new Error('Failed to fetch transfer logs');
    return res.json();
  },

  // Bulk save (Excel/CSV upload)
  async uploadStudents(students, batchId, logInfo = {}) {
    const res = await fetch(`${API_BASE}/students/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ students, batchId, logInfo })
    });
    if (!res.ok) throw new Error('Failed to bulk upload students');
    return res.json();
  },

  // Multi-Year Statistics
  async getMultiYearStats() {
    const res = await fetch(`${API_BASE}/stats/multi-year`);
    if (!res.ok) throw new Error('Failed to fetch multi-year stats');
    return res.json();
  },

  // Reset database
  async resetDatabase() {
    const res = await fetch(`${API_BASE}/reset`, {
      method: 'POST'
    });
    if (!res.ok) throw new Error('Failed to reset database');
    return res.json();
  }
};
