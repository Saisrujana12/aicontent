const configuredApiBaseUrl = import.meta.env.VITE_API_URL?.trim();

export const API_BASE_URL = (configuredApiBaseUrl || '/api').replace(/\/+$/, '');

export function buildApiUrl(path = '') {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export function getRequestErrorMessage(error, fallbackMessage = 'Something went wrong') {
  if (error instanceof TypeError && /fetch/i.test(error.message)) {
    return 'Backend is not reachable. Start the backend server on http://localhost:5000 and try again.';
  }

  return error?.message || fallbackMessage;
}
