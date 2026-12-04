const configuredApiUrl = import.meta.env.VITE_API_BASE_URL?.trim()

if (!configuredApiUrl) {
  throw new Error('VITE_API_BASE_URL must be set to the backend API URL.')
}

if (import.meta.env.PROD) {
  let parsedApiUrl
  try {
    parsedApiUrl = new URL(configuredApiUrl)
  } catch {
    throw new Error('VITE_API_BASE_URL must be a valid HTTPS URL.')
  }

  if (
    parsedApiUrl.protocol !== 'https:' ||
    ['localhost', '127.0.0.1', '::1'].includes(parsedApiUrl.hostname)
  ) {
    throw new Error('VITE_API_BASE_URL must use HTTPS and cannot point to localhost.')
  }
}

export const API_BASE_URL = configuredApiUrl.replace(/\/+$/, '')
