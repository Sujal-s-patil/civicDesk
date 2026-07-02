const apiUrl = import.meta.env.VITE_API_URL || import.meta.env.REACT_APP_API_URL || 'http://localhost:8000';

if (typeof globalThis.process === 'undefined') {
  globalThis.process = { env: {} };
}

globalThis.process.env = {
  ...globalThis.process.env,
  NODE_ENV: import.meta.env.MODE || 'development',
  REACT_APP_API_URL: apiUrl,
};
