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
  } catch {
    throw new ApiError('Cannot reach the API server. Is the backend running on port 8000?', 0)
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

  startOptimize: (id) => request(`/api/scenarios/${id}/optimize?async=true`, { method: 'POST' }),
  getJob: (jobId) => request(`/api/jobs/${jobId}`),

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

/**
 * Poll an async optimization job until it finishes.
 * `signal.cancelled = true` stops polling (the server job keeps running).
 */
export async function pollJob(jobId, { intervalMs = 400, timeoutMs = 180000, signal } = {}) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (signal?.cancelled) throw new ApiError('Stopped waiting for the optimizer.', -1)
    const job = await api.getJob(jobId)
    if (job.status === 'done') return job
    if (job.status === 'failed') throw new ApiError(job.error || 'Optimization job failed', 500)
    await new Promise((r) => setTimeout(r, intervalMs))
  }
  throw new ApiError('Timed out waiting for the optimizer.', 408)
}
