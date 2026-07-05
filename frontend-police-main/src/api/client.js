const apiBase = (import.meta.env.VITE_API_URL ?? import.meta.env.REACT_APP_API_URL ?? 'http://localhost:8000').replace(/\/$/, '')

function buildUrl(path) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${apiBase}${normalizedPath}`
}

async function request(path, { body, method = 'GET', headers, ...options } = {}) {
  const response = await fetch(buildUrl(path), {
    method,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : isFormData ? {} : { "Content-Type": 'application/json' }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: isFormData ? body : JSON.stringify(body) }),
    ...rest,
  })

  if (response.status === 204) {
    return null
  }
  const payload = await response.json()
  console.log(payload)
  if (!response.ok) {
    const message =
      (payload && typeof payload === 'object' && payload.message) ||
      (typeof payload === 'string' && payload.trim()) ||
      'Request failed'
    throw new Error(message)
  }

  return payload
}

export const api = {
  get: (path, options) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options) => request(path, { ...options, body, method: 'POST' }),
  put: (path, body, options) => request(path, { ...options, body, method: 'PUT' }),
}

export function getSessionUser() {
  try {
    return JSON.parse(sessionStorage.getItem('userData') || 'null')
  } catch {
    return null
  }
}
