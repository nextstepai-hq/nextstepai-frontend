import axios from 'axios'
import { API_BASE_URL } from './apiConfig'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor - Add JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor - Handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    const authRequestWithoutRefresh = /^\/auth\/(login|register|forgot-password|reset-password)(\?|$)/.test(
      originalRequest?.url || ''
    )

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      authRequestWithoutRefresh
    ) {
      return Promise.reject(error)
    }

    originalRequest._retry = true
    const refreshToken = localStorage.getItem('refreshToken')

    if (!refreshToken) {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      window.location.href = '/login'
      return Promise.reject(error)
    }

    try {
      const { data } = await axios.post(`${API_BASE_URL}/auth/refresh`, {
        refresh_token: refreshToken,
      })

      localStorage.setItem('accessToken', data.access_token)
      originalRequest.headers.Authorization = `Bearer ${data.access_token}`

      return api(originalRequest)
    } catch (refreshError) {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      window.location.href = '/login'
      return Promise.reject(refreshError)
    }
  }
)

// ============ AUTH APIs ============
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  googleLogin: () => window.location.href = `${API_BASE_URL}/auth/google`,
  getMe: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
  refresh: (refreshToken) => api.post('/auth/refresh', { refresh_token: refreshToken }),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: ({ email, token, password }) => api.post('/auth/reset-password', { email, token, password, password_confirmation: password }),
}

// ============ SKILL GAP APIs ============
export const skillGapAPI = {
  // `config` is optional (e.g. { onUploadProgress }) — endpoint and payload are unchanged.
  analyze: (formData, config = {}) => api.post('/skill-gap/analyze', formData, {
    ...config,
    headers: { 'Content-Type': 'multipart/form-data', ...(config.headers || {}) },
  }),
}

export const skillAssessmentAPI = {
  generate: (data) => api.post('/skill-assessments', data),
  submit: (id, answers) => api.post(`/skill-assessments/${id}/submit`, { answers }),
}

// ============ ROADMAP APIs ============
export const roadmapAPI = {
  getAll: () => api.get('/roadmaps'),
  generate: (data) => api.post('/roadmaps/generate', data),
  getOne: (id) => api.get(`/roadmaps/${id}`),
  delete: (id) => api.delete(`/roadmaps/${id}`),
  getVideos: (id, skillName, language) => api.get(`/roadmaps/${id}/videos`, { params: { skill: skillName, language } }),
}

// ============ PROGRESS APIs ============
export const progressAPI = {
  start: (data) => api.post('/progress/start', data),
  complete: (id, data) => api.post(`/progress/${id}/complete`, data),
  trackVideo: (id, videoId) => api.post(`/progress/${id}/track-video`, { video_id: videoId }),
  getRoadmapProgress: (roadmapId) => api.get(`/progress/roadmap/${roadmapId}`),
  getWeeklyInsights: () => api.get('/progress/weekly-insights'),
}

// ============ CERTIFICATE APIs ============
export const certificateAPI = {
  getAll: () => api.get('/certificates'),
  generate: (roadmapId) => api.post(`/certificates/generate/${roadmapId}`),
  verify: (id) => api.get(`/certificates/verify/${id}`),
  download: (id, format = 'pdf', { signal, onDownloadProgress } = {}) =>
    api.get(`/certificates/${id}/download`, {
      params: { format },
      headers: { Accept: 'application/json' },
      responseType: 'blob',
      signal,
      onDownloadProgress,
    }),
}

// ============ PROFILE APIs ============
export const profileAPI = {
  update: (data) => api.put('/profile', data),
  uploadAvatar: (formData) => api.post('/profile/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  deleteAvatar: () => api.delete('/profile/avatar'),
  saveLocation: (coords) => api.post('/profile/location', coords),
}

// ============ GAMIFICATION APIs ============
export const gamificationAPI = {
  getLeaderboard: (params) => api.get('/gamification/leaderboard', { params }),
  getBadges: () => api.get('/gamification/badges'),
  getStats: () => api.get('/gamification/stats'),
}

// ============ ADMIN APIs ============
export const adminAPI = {
  getUsers: (params) => api.get('/admin/users', { params }),
  exportUsers: (params) => api.get('/admin/users/export', { params, responseType: 'blob' }),
  getUser: (id) => api.get(`/admin/users/${id}`),
  triggerPasswordReset: (id) => api.post(`/admin/users/${id}/password-reset`),
  getStats: () => api.get('/admin/stats'),
  getReports: (params) => api.get('/admin/reports', { params }),
  getAuditLogs: (params) => api.get('/admin/audit-logs', { params }),
  getResumeAnalyses: (params) => api.get('/admin/resume-analyses', { params }),
  getQuizAttempts: (params) => api.get('/admin/quiz-attempts', { params }),
  updateUserStatus: (id, status) => api.patch(`/admin/users/${id}/status`, { status }),
  getPracticeReviews: () => api.get('/admin/practice-reviews'),
  reviewPracticeTask: (progressId, data) => api.post(`/admin/practice-reviews/${progressId}`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  updateRole: (id, role) => api.patch(`/admin/users/${id}/role`, { role }),
  deleteCertificate: (id, reason) => api.delete(`/admin/certificates/${id}`, { data: { reason } }),
  getCertificates: (params) => api.get('/admin/certificates', { params }),
  getQuizzes: (params) => api.get('/admin/quizzes', { params }),
  createQuiz: (data) => api.post('/admin/quizzes', data),
  updateQuiz: (id, data) => api.put(`/admin/quizzes/${id}`, data),
  getCareerRoles: (params) => api.get('/admin/career-roles', { params }),
  createCareerRole: (data) => api.post('/admin/career-roles', data),
  updateCareerRole: (id, data) => api.put(`/admin/career-roles/${id}`, data),
  archiveCareerRole: (id) => api.delete(`/admin/career-roles/${id}`),
  getSkills: (params) => api.get('/admin/skills', { params }),
  createSkill: (data) => api.post('/admin/skills', data),
  updateSkill: (id, data) => api.put(`/admin/skills/${id}`, data),
  archiveSkill: (id) => api.delete(`/admin/skills/${id}`),
  getRoadmapTemplates: (params) => api.get('/admin/roadmap-templates', { params }),
  createRoadmapTemplate: (data) => api.post('/admin/roadmap-templates', data),
  updateRoadmapTemplate: (id, data) => api.put(`/admin/roadmap-templates/${id}`, data),
  archiveRoadmapTemplate: (id) => api.delete(`/admin/roadmap-templates/${id}`),
  getMedia: (params) => api.get('/admin/media', { params }),
  // Optional `config` (e.g. { onUploadProgress }); endpoint and payload unchanged.
  uploadMedia: (formData, config = {}) => api.post('/admin/media', formData, {
    ...config,
    headers: { 'Content-Type': 'multipart/form-data', ...(config.headers || {}) },
  }),
  downloadMedia: (id) => api.get(`/admin/media/${id}/download`, { responseType: 'blob' }),
  deleteMedia: (id) => api.delete(`/admin/media/${id}`),
  getNotificationTemplates: () => api.get('/admin/notification-templates'),
  createNotificationTemplate: (data) => api.post('/admin/notification-templates', data),
  updateNotificationTemplate: (id, data) => api.put(`/admin/notification-templates/${id}`, data),
  publishAnnouncement: (data) => api.post('/admin/announcements', data),
  getSettings: () => api.get('/admin/settings'),
  updateSettings: (settings) => api.put('/admin/settings', { settings }),
  getCourses: (params) => api.get('/admin/courses', { params }),
  getCourse: (id) => api.get(`/admin/courses/${id}`),
  createCourse: (data) => api.post('/admin/courses', data),
  updateCourse: (id, data) => api.put(`/admin/courses/${id}`, data),
  deleteCourse: (id) => api.delete(`/admin/courses/${id}`),
  addLesson: (courseId, data) => api.post(`/admin/courses/${courseId}/lessons`, data),
  updateLesson: (id, data) => api.put(`/admin/lessons/${id}`, data),
  deleteLesson: (id) => api.delete(`/admin/lessons/${id}`),
}

// ============ QUIZ APIs ============
export const quizAPI = {
  get: (params) => api.get('/quiz', { params }), // video_id, video_title, skill_name
  submit: (data) => api.post('/quiz/submit', data), // quiz_id, answers, progress_id, node_id
}

export const announcementsAPI = {
  getAll: () => api.get('/announcements'),
}

export const socialLinksAPI = {
  getAll: () => api.get('/social-links'),
}

export const roadmapTemplateAPI = {
  getPublished: () => api.get('/roadmap-templates'),
}

export const resumeAPI = {
  getAll: () => api.get('/resumes'),
  getOne: (id) => api.get(`/resumes/${id}`),
  generate: (data) => api.post('/resumes/generate', data),
  improveExisting: (formData) => api.post('/resumes/improve-existing', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  update: (id, data) => api.put(`/resumes/${id}`, data),
  download: (id, format = 'pdf') => api.get(`/resumes/${id}/download`, {
    params: { format },
    responseType: 'blob',
  }),
  uploadPhoto: (id, formData) => api.post(`/resumes/${id}/photo`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
}

export default api

// ============ CAREER COPILOT APIs ============
export const copilotAPI = {
  getSummary: () => api.get('/ai/summary'),
  getConversations: (params) => api.get('/ai/conversations', { params }),
  getConversation: (id) => api.get(`/ai/conversations/${id}`),
  deleteConversation: (id) => api.delete(`/ai/conversations/${id}`),
  // Non-streaming fallback: the complete reply as JSON.
  chat: (data, config = {}) => api.post('/ai/chat', data, config),
}

/** Error raised by streamCopilotReply; `retryable` mirrors the server's flag. */
export class CopilotError extends Error {
  constructor(message, { status = 0, code = '', retryable = true } = {}) {
    super(message)
    this.status = status
    this.code = code
    this.retryable = retryable
  }
}

/**
 * Stream a Career Copilot reply over server-sent events.
 * axios cannot read a response body incrementally in the browser, so this uses
 * fetch with the same bearer token. On 401 it lets the axios interceptor
 * refresh the session (via /auth/me), then retries once.
 *
 * Calls onEvent({ type: 'status' | 'delta', ... }) as events arrive and
 * resolves with the final "done" payload.
 */
export async function streamCopilotReply({ message, conversationId, signal, onEvent }, attempt = 0) {
  if (typeof ReadableStream === 'undefined' || typeof TextDecoder === 'undefined') {
    const { data } = await copilotAPI.chat({ message, conversation_id: conversationId || undefined }, { signal })
    return data
  }

  const token = localStorage.getItem('accessToken')
  const response = await fetch(`${API_BASE_URL}/ai/chat/stream`, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ message, conversation_id: conversationId || undefined }),
  })

  if (response.status === 401 && attempt === 0) {
    await authAPI.getMe() // refreshes the access token, or redirects to login
    return streamCopilotReply({ message, conversationId, signal, onEvent }, 1)
  }

  const contentType = response.headers.get('content-type') || ''
  if (!response.ok || !contentType.includes('text/event-stream') || !response.body) {
    let body = {}
    try { body = await response.json() } catch { /* not JSON */ }
    const firstError = body.errors ? Object.values(body.errors)[0]?.[0] : null
    throw new CopilotError(firstError || body.message || `Request failed (${response.status})`, {
      status: response.status,
      code: body.code,
      retryable: body.retryable ?? response.status >= 500,
    })
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let result = null

  const handleBlock = (block) => {
    let event = 'message'
    const dataLines = []
    for (const line of block.split('\n')) {
      if (line.startsWith('event:')) event = line.slice(6).trim()
      else if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart())
    }
    if (!dataLines.length) return
    let data
    try { data = JSON.parse(dataLines.join('\n')) } catch { return }
    if (event === 'delta') onEvent?.({ type: 'delta', text: data.text || '' })
    else if (event === 'status') onEvent?.({ type: 'status', stage: data.stage })
    else if (event === 'done') result = data
    else if (event === 'error') throw new CopilotError(data.message || 'The copilot could not answer.', { code: data.code, retryable: data.retryable !== false })
  }

  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n')
    let index
    while ((index = buffer.indexOf('\n\n')) !== -1) {
      handleBlock(buffer.slice(0, index))
      buffer = buffer.slice(index + 2)
    }
  }
  if (buffer.trim()) handleBlock(buffer)

  if (!result) {
    throw new CopilotError('The connection closed before the reply finished. Please try again.', { code: 'stream_incomplete', retryable: true })
  }
  return result
}
