// API utility client for communicating with the PHP backend

const DEFAULT_API_URL = 'http://localhost:8000';

const normalizeApiUrl = (url) => {
  if (!url) return '';
  const trimmed = url.trim();
  if (/^https?:\/\//.test(trimmed)) {
    let cleaned = trimmed.replace(/\/+$|\/?$/g, '');
    if (cleaned.endsWith('/backend')) {
      cleaned = cleaned.slice(0, -'/backend'.length);
    }
    return cleaned;
  }
  return trimmed.replace(/\/+$|\/?$/g, '');
};

export const getApiBaseUrl = () => {
  const defaultUrl = import.meta.env && import.meta.env.PROD ? '/backend' : DEFAULT_API_URL;
  const storedUrl = localStorage.getItem('adiba_api_url');
  const baseUrl = storedUrl || defaultUrl;
  return normalizeApiUrl(baseUrl) || defaultUrl;
};

export const setApiBaseUrl = (url) => {
  const normalized = normalizeApiUrl(url);
  localStorage.setItem('adiba_api_url', normalized);
};

// Generic fetch wrapper with error handling
const fetchJson = async (endpoint, options = {}) => {
  const baseUrl = getApiBaseUrl().replace(/\/$/, ''); // Remove trailing slash
  const url = `${baseUrl}${endpoint}`;
  
  const defaultHeaders = {
    'Content-Type': 'application/json',
  };

  const token = localStorage.getItem('adiba_auth_token');
  if (token) {
    defaultHeaders['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.message || `HTTP error! status: ${response.status}`);
    }
    return result;
  } catch (error) {
    console.error(`API Fetch Error [${url}]:`, error);
    throw error;
  }
};

export const api = {
  // Connection & DB Setup
  testConnection: async () => {
    try {
      const res = await fetchJson('/api/stats.php');
      return { connected: true, data: res.data };
    } catch (err) {
      if (err.message && (err.message.includes('Unauthorized') || err.message.includes('401'))) {
         // It's connected but unauthorized, which means the DB is working and API is alive
         return { connected: true, data: null };
      }
      return { connected: false, error: err.message };
    }
  },

  setupDatabase: async () => {
    // The key must match SETUP_SECRET_KEY in backend/setup.php
    return fetchJson('/setup.php?key=adiba_setup_2025_xK9p!qZ#wL');
  },

  // Auth
  login: async (username, password) => {
    return fetchJson('/api/auth.php', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },

  logout: async () => {
    try {
        await fetchJson('/api/auth.php', { method: 'DELETE' });
    } catch(e) {
        console.warn("Logout request failed:", e);
    }
    localStorage.removeItem('adiba_auth_token');
    localStorage.removeItem('adiba_auth_user');
  },

  // Users Management
  getUsers: async () => {
    return fetchJson('/api/users.php');
  },

  createUser: async (userData) => {
    return fetchJson('/api/users.php', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },

  updateUser: async (userData) => {
    return fetchJson('/api/users.php', {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
  },

  deleteUser: async (id) => {
    return fetchJson(`/api/users.php?id=${id}`, {
      method: 'DELETE',
    });
  },

  // Stats / Dashboard
  getStats: async () => {
    return fetchJson('/api/stats.php');
  },

  // Products CRUD
  getProducts: async () => {
    return fetchJson('/api/products.php');
  },

  createProduct: async (productData) => {
    return fetchJson('/api/products.php', {
      method: 'POST',
      body: JSON.stringify(productData),
    });
  },

  updateProduct: async (productData) => {
    return fetchJson('/api/products.php', {
      method: 'PUT',
      body: JSON.stringify(productData),
    });
  },

  deleteProduct: async (id) => {
    return fetchJson(`/api/products.php?id=${id}`, {
      method: 'DELETE',
    });
  },

  // Transactions
  getTransactions: async () => {
    return fetchJson('/api/transactions.php');
  },

  createTransaction: async (txData) => {
    return fetchJson('/api/transactions.php', {
      method: 'POST',
      body: JSON.stringify(txData),
    });
  },

  updateTransactionPrice: async (data) => {
    return fetchJson('/api/transactions.php', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  // Companies CRUD
  getCompanies: async () => {
    return fetchJson('/api/companies.php');
  },

  createCompany: async (companyData) => {
    return fetchJson('/api/companies.php', {
      method: 'POST',
      body: JSON.stringify(companyData),
    });
  },

  updateCompany: async (companyData) => {
    return fetchJson('/api/companies.php', {
      method: 'PUT',
      body: JSON.stringify(companyData),
    });
  },

  deleteCompany: async (id) => {
    return fetchJson(`/api/companies.php?id=${id}`, {
      method: 'DELETE',
    });
  },

  // Reports
  getReports: async (companyId = null, startDate = null, endDate = null) => {
    let query = '?';
    if (companyId) query += `company_id=${companyId}&`;
    if (startDate) query += `start_date=${startDate}&`;
    if (endDate) query += `end_date=${endDate}`;
    return fetchJson(`/api/reports.php${query}`);
  },

  // Image Upload
  uploadImage: async (file) => {
    const baseUrl = getApiBaseUrl().replace(/\/$/, '');
    const url = `${baseUrl}/api/upload.php`;
    const formData = new FormData();
    formData.append('image', file);

    const headers = {};
    const token = localStorage.getItem('adiba_auth_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: headers,
        body: formData,
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || `HTTP error! status: ${response.status}`);
      }
      return result;
    } catch (error) {
      console.error(`API Fetch Error [${url}]:`, error);
      throw error;
    }
  },

  // Daily Stock
  getDailyStock: async (date = null) => {
    let query = '';
    if (date) query = `?date=${date}`;
    return fetchJson(`/api/daily_stock.php${query}`);
  },

  updateDailyStock: async (stockData) => {
    return fetchJson('/api/daily_stock.php', {
      method: 'POST',
      body: JSON.stringify(stockData),
    });
  },

  // Expenses
  getExpenses: async (date = null) => {
    let query = '';
    if (date) query = `?date=${date}`;
    return fetchJson(`/api/expenses.php${query}`);
  },

  createExpense: async (expenseData) => {
    return fetchJson('/api/expenses.php', {
      method: 'POST',
      body: JSON.stringify(expenseData),
    });
  },

  deleteExpense: async (id) => {
    return fetchJson(`/api/expenses.php?id=${id}`, {
      method: 'DELETE',
    });
  }
};
