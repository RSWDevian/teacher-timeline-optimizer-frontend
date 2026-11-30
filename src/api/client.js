const BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

function formatDetail(detail) {
  if (!detail) return null
  if (typeof detail === 'string') return detail
  // FastAPI 422: [{loc: [...], msg}]
  if (Array.isArray(detail)) {
    return detail.map((d) => `${(d.loc || []).filter((p) => p !== 'body').join(' › ')}: ${d.msg}`).join('\n')
  }
  return JSON.stringify(detail)
}

async function request(path, options = {}) {
  let res
  try {
    res = await fetch(`${BASE}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    })
  } catch (e) {
    if (e.name === 'AbortError') throw new ApiError('Stopped waiting for the optimizer.', -1)
    throw new ApiError('Cannot reach the API server. Is the backend running?', 0)
  }
  if (!res.ok) {
    let message = res.statusText || `HTTP ${res.status}`
    try {
      const body = await res.json()
      message = formatDetail(body.detail) || message
    } catch { /* keep statusText */ }
    throw new ApiError(message, res.status)
  }
  return res.json()
}

const json = (method, body) => ({ method, body: JSON.stringify(body) })

export const api = {
  health: () => request('/health'),

  listScenarios: () => request('/api/scenarios'),
  getScenario: (id) => request(`/api/scenarios/${id}`),
  createScenario: (data) => request('/api/scenarios', json('POST', toPayload(data))),
  updateScenario: (id, data) => request(`/api/scenarios/${id}`, json('PUT', toPayload(data))),
  deleteScenario: (id) => request(`/api/scenarios/${id}`, { method: 'DELETE' }),

  // Synchronous solve: works on serverless hosts (the async job mode keeps jobs in server memory).
  optimize: (id, { signal } = {}) => request(`/api/scenarios/${id}/optimize`, { method: 'POST', signal }),

  listSchedules: (scenarioId) => request(`/api/scenarios/${scenarioId}/schedules`),
  deleteSchedule: (scenarioId, scheduleId) =>
    request(`/api/scenarios/${scenarioId}/schedules/${scheduleId}`, { method: 'DELETE' }),
}

/** Strip server-only fields so a scenario can be sent back with POST/PUT. */
export function toPayload(s) {
  return {
    name: s.name?.trim() || 'Untitled scenario',
    description: s.description || '',
    teachers: s.teachers || [],
    rooms: s.rooms || [],
    class_groups: s.class_groups || [],
    courses: s.courses || [],
    preferences: s.preferences || {},
  }
}
