import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { api, toPayload } from '../api/client'
import { DEFAULT_PREFERENCES } from '../api/constants'

const normalize = (s) => ({
  ...toPayload(s),
  preferences: { ...DEFAULT_PREFERENCES, ...(s.preferences || {}) },
})

/** Rename an id everywhere it is referenced, so editing ids never breaks links. */
function cascadeRename(draft, key, oldId, newId) {
  if (oldId === newId || !oldId) return draft
  if (key === 'teachers') {
    return {
      ...draft,
      courses: draft.courses.map((c) => ({
        ...c, allowed_teachers: c.allowed_teachers.map((t) => (t === oldId ? newId : t)),
      })),
    }
  }
  if (key === 'class_groups') {
    return { ...draft, courses: draft.courses.map((c) => (c.class_group_id === oldId ? { ...c, class_group_id: newId } : c)) }
  }
  return draft
}

/** Remove references to a deleted entity. */
function cascadeDelete(draft, key, id) {
  if (key === 'teachers') {
    return { ...draft, courses: draft.courses.map((c) => ({ ...c, allowed_teachers: c.allowed_teachers.filter((t) => t !== id) })) }
  }
  if (key === 'class_groups') {
    return { ...draft, courses: draft.courses.map((c) => (c.class_group_id === id ? { ...c, class_group_id: null } : c)) }
  }
  return draft
}

export function useScenario(id) {
  const [saved, setSaved] = useState(null)
  const [draft, setDraft] = useState(null)
  // Which scenario id the loaded data / error / schedules belong to; loading is derived from it.
  const [loadedFor, setLoadedFor] = useState(null)
  const [errorState, setErrorState] = useState({ id: null, error: null })
  const [saving, setSaving] = useState(false)
  const [schedules, setSchedules] = useState([])
  const [schedulesFor, setSchedulesFor] = useState(null)
  const [optimizing, setOptimizing] = useState(null) // { startedAt } while running
  const cancelRef = useRef(null)

  const loadSchedules = useCallback(async () => {
    const list = await api.listSchedules(id)
    setSchedules(list)
    setSchedulesFor(id)
  }, [id])

  useEffect(() => {
    let alive = true
    api.getScenario(id)
      .then((s) => {
        if (!alive) return
        const n = normalize(s)
        setSaved({ ...n, id: s.id, created_at: s.created_at })
        setDraft(n)
        setLoadedFor(id)
      })
      .catch((e) => alive && setErrorState({ id, error: e }))
    api.listSchedules(id)
      .then((list) => { if (alive) { setSchedules(list); setSchedulesFor(id) } })
      .catch(() => alive && setSchedulesFor(id))
    return () => { alive = false }
  }, [id])

  const error = errorState.id === id ? errorState.error : null
  const loading = loadedFor !== id && !error
  const schedulesLoading = schedulesFor !== id

  const dirty = useMemo(
    () => !!saved && !!draft && JSON.stringify(toPayload(saved)) !== JSON.stringify(toPayload(draft)),
    [saved, draft],
  )

  const update = useCallback((patch) => setDraft((d) => ({ ...d, ...(typeof patch === 'function' ? patch(d) : patch) })), [])

  const upsertEntity = useCallback((key, item, originalId) => {
    setDraft((d) => {
      const list = d[key]
      const idx = originalId != null ? list.findIndex((x) => x.id === originalId) : -1
      const next = idx >= 0 ? list.map((x, i) => (i === idx ? item : x)) : [...list, item]
      return cascadeRename({ ...d, [key]: next }, key, originalId, item.id)
    })
  }, [])

  const removeEntity = useCallback((key, entityId) => {
    setDraft((d) => cascadeDelete({ ...d, [key]: d[key].filter((x) => x.id !== entityId) }, key, entityId))
  }, [])

  const save = useCallback(async () => {
    setSaving(true)
    try {
      const s = await api.updateScenario(id, draft)
      const n = normalize(s)
      setSaved({ ...n, id: s.id, created_at: s.created_at })
      setDraft(n)
      return s
    } finally {
      setSaving(false)
    }
  }, [id, draft])

  const discard = useCallback(() => setDraft(saved ? normalize(saved) : null), [saved])

  /** Saves if needed, runs the solver (synchronous request), returns { result, schedule_id }. */
  const optimize = useCallback(async () => {
    if (dirty) await save()
    const controller = new AbortController()
    cancelRef.current = controller
    setOptimizing({ startedAt: Date.now() })
    try {
      const { schedule_id: scheduleId, ...result } = await api.optimize(id, { signal: controller.signal })
      if (scheduleId) await loadSchedules()
      return { result, schedule_id: scheduleId }
    } finally {
      setOptimizing(null)
      cancelRef.current = null
    }
  }, [dirty, save, id, loadSchedules])

  const cancelOptimize = useCallback(() => { cancelRef.current?.abort() }, [])

  const deleteSchedule = useCallback(async (scheduleId) => {
    await api.deleteSchedule(id, scheduleId)
    setSchedules((list) => list.filter((s) => s.id !== scheduleId))
  }, [id])

  return {
    saved, draft, loading, error, dirty, saving, schedules, schedulesLoading, optimizing,
    update, upsertEntity, removeEntity, save, discard, optimize, cancelOptimize, deleteSchedule, loadSchedules,
  }
}
