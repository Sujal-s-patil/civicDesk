const apiBase = (import.meta.env.VITE_API_URL ?? import.meta.env.REACT_APP_API_URL ?? 'http://localhost:8000').replace(/\/$/, '')

function buildUrl(path) {
  if (!path) {
    return apiBase;
  }
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${apiBase}${normalizedPath}`;
}

async function request(path, options = {}) {
  const { body, headers, ...rest } = options;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const response = await fetch(buildUrl(path), {
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: isFormData ? body : JSON.stringify(body) }),
    ...rest,
  });

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') ?? '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      (payload && typeof payload === 'object' && 'message' in payload && payload.message) ||
      (typeof payload === 'string' && payload.trim()) ||
      response.statusText ||
      'Request failed';

    throw new Error(message);
  }

  return payload;
}

export const api = {
  get: (path, options) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options) => request(path, { ...options, body, method: 'POST' }),
  put: (path, body, options) => request(path, { ...options, body, method: 'PUT' }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
};

export function getSessionUser() {
  try {
    return JSON.parse(sessionStorage.getItem('userData') || 'null');
  } catch {
    return null;
  }
}