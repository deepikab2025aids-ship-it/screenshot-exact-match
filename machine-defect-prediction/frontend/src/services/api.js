import axios from 'axios';

const client = axios.create({ baseURL: '/api', timeout: 5000 });
const get = (url, config) => client.get(url, config).then((response) => response.data);

export const api = {
  latestSensors: (signal) => get('/sensors/latest', { signal }),
  history: (params, signal) => get('/sensors/history', { params, signal }),
  latestPrediction: (signal) => get('/predictions/latest', { signal }),
  stats: (signal) => get('/dashboard/stats', { signal }),
  status: (signal) => get('/simulation/status', { signal }),
  start: () => client.post('/simulation/start'),
  stop: () => client.post('/simulation/stop'),
  exportCsv: (params) => client.get('/reports/export', { params, responseType: 'blob', timeout: 120000 }),
};

export async function downloadReport(params) {
  const response = await api.exportCsv(params);
  const match = /filename="([^"]+)"/.exec(response.headers['content-disposition'] || '');
  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = match ? match[1] : 'sensor_history.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
