import { DAYS, PERIODS, SLOTS_PER_WEEK } from '../api/constants'

/**
 * Client-side checks that mirror the solver's pre-flight checks, so problems are
 * visible while editing. Each issue: { level: 'error' | 'warning', tab, message }.
 */
export function validateScenario(s) {
  const issues = []
  const add = (level, tab, message) => issues.push({ level, tab, message })

  const dupes = (items) => {
    const seen = new Set()
    const d = new Set()
    for (const it of items) (seen.has(it.id) ? d : seen).add(it.id)
    return [...d]
  }
  for (const [key, label] of [['teachers', 'teacher'], ['rooms', 'room'], ['class_groups', 'class group'], ['courses', 'course']]) {
    const d = dupes(s[key] || [])
    if (d.length) add('error', key, `Duplicate ${label} id${d.length > 1 ? 's' : ''}: ${d.join(', ')}`)
    for (const it of s[key] || []) if (!String(it.id || '').trim()) add('error', key, `A ${label} has an empty id.`)
  }

  const teachers = new Map((s.teachers || []).map((t) => [t.id, t]))
  const groups = new Map((s.class_groups || []).map((g) => [g.id, g]))
  const rooms = s.rooms || []
  const labs = rooms.filter((r) => r.is_lab)

  if (!(s.courses || []).length) add('warning', 'courses', 'No courses yet — add at least one course to optimize.')
  if (!rooms.length) add('error', 'rooms', 'No rooms defined.')
  if (!(s.teachers || []).length) add('error', 'teachers', 'No teachers defined.')

  const groupHours = {}
  for (const c of s.courses || []) {
    const name = `Course ${c.id}`
    const allowed = (c.allowed_teachers || []).filter((id) => teachers.has(id))
    const missing = (c.allowed_teachers || []).filter((id) => !teachers.has(id))
    if (missing.length) add('error', 'courses', `${name} references unknown teacher(s): ${missing.join(', ')}.`)
    const eligible = allowed.filter((id) => (teachers.get(id).subject || []).includes(c.subject))
    if (!c.allowed_teachers?.length) add('error', 'courses', `${name} has no allowed teachers.`)
    else if (!eligible.length) add('error', 'courses', `${name}: none of its teachers teach ${c.subject}.`)

    if (c.class_group_id && !groups.has(c.class_group_id)) {
      add('error', 'courses', `${name} references unknown class group '${c.class_group_id}'.`)
    }
    const size = groups.get(c.class_group_id)?.size
    const candidateRooms = rooms.filter((r) => (!c.requires_lab || r.is_lab) && (size == null || r.capacity >= size))
    if (c.requires_lab && !labs.length) add('error', 'rooms', `${name} needs a lab, but there are no lab rooms.`)
    else if (!candidateRooms.length) add('error', 'rooms', `${name}: no room is big enough for ${size} students${c.requires_lab ? ' (lab)' : ''}.`)

    const freeSlots = new Set()
    for (const id of eligible) {
      const t = teachers.get(id)
      for (const d of DAYS) {
        if (t.available_days?.length && !t.available_days.includes(d)) continue
        for (const p of PERIODS) if (!(t.unavailable_slots || []).includes(`${d}-${p}`)) freeSlots.add(`${d}-${p}`)
      }
    }
    if (eligible.length && c.required_hours > freeSlots.size) {
      add('error', 'teachers', `${name} needs ${c.required_hours}h but its teachers are free for only ${freeSlots.size} periods.`)
    }
    if (c.max_per_day != null) {
      const days = new Set([...freeSlots].map((k) => k.split('-')[0])).size
      if (c.required_hours > days * c.max_per_day) {
        add('error', 'courses', `${name} needs ${c.required_hours}h but max ${c.max_per_day}/day over ${days} available day(s) allows ${days * c.max_per_day}.`)
      }
    }
    const cap = eligible.reduce((n, id) => n + (teachers.get(id).max_hours_per_week || 0), 0)
    if (eligible.length && c.required_hours > cap) {
      add('warning', 'teachers', `${name} needs ${c.required_hours}h; its teachers' combined weekly limit is ${cap}h.`)
    }
    if (c.class_group_id) groupHours[c.class_group_id] = (groupHours[c.class_group_id] || 0) + (c.required_hours || 0)
  }

  for (const [gid, h] of Object.entries(groupHours)) {
    if (h > SLOTS_PER_WEEK) add('error', 'class_groups', `${groups.get(gid)?.name || gid} needs ${h}h but a week has ${SLOTS_PER_WEEK} periods.`)
  }
  const labHours = (s.courses || []).filter((c) => c.requires_lab).reduce((n, c) => n + (c.required_hours || 0), 0)
  if (labs.length && labHours > labs.length * SLOTS_PER_WEEK) {
    add('error', 'rooms', `Lab courses need ${labHours}h; labs offer only ${labs.length * SLOTS_PER_WEEK} periods.`)
  }
  const totalHours = (s.courses || []).reduce((n, c) => n + (c.required_hours || 0), 0)
  if (rooms.length && totalHours > rooms.length * SLOTS_PER_WEEK) {
    add('error', 'rooms', `Courses need ${totalHours}h in total; rooms offer only ${rooms.length * SLOTS_PER_WEEK} periods.`)
  }
  const teacherCap = (s.teachers || []).reduce((n, t) => n + (t.max_hours_per_week || 0), 0)
  if (totalHours > teacherCap) {
    add('warning', 'teachers', `Courses need ${totalHours}h; all teachers together allow ${teacherCap}h per week.`)
  }
  return issues
}

/** Next free id like t1, t2… for a list of entities. */
export function nextId(items, prefix) {
  const used = new Set(items.map((i) => i.id))
  let n = items.length + 1
  while (used.has(`${prefix}${n}`)) n += 1
  return `${prefix}${n}`
}

export function scenarioStats(s) {
  const totalHours = (s.courses || []).reduce((n, c) => n + (c.required_hours || 0), 0)
  return {
    totalHours,
    roomSlots: (s.rooms || []).length * SLOTS_PER_WEEK,
    teacherCapacity: (s.teachers || []).reduce((n, t) => n + (t.max_hours_per_week || 0), 0),
    labHours: (s.courses || []).filter((c) => c.requires_lab).reduce((n, c) => n + (c.required_hours || 0), 0),
    labSlots: (s.rooms || []).filter((r) => r.is_lab).length * SLOTS_PER_WEEK,
  }
}
