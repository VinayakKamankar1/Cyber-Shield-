import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

export async function analyzeUrl(url) {
  const response = await apiClient.post('/api/analyze', { url });
  return response.data;
}

export async function evaluateDataset(items, threshold) {
  const response = await apiClient.post('/api/evaluate', { items, threshold });
  return response.data;
}
