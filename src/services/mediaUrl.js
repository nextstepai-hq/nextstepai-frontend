import { API_BASE_URL } from './apiConfig'

const apiOrigin = new URL(API_BASE_URL).origin

export const resolveMediaUrl = (value) => {
  if (!value) return ''

  try {
    const url = new URL(value, `${apiOrigin}/`)
    if (/^\/storage\/(avatars|resume-photos)\//.test(url.pathname)) {
      return `${apiOrigin}${url.pathname}${url.search}${url.hash}`
    }
    return url.href
  } catch {
    return value
  }
}
