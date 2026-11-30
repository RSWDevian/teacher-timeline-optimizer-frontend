export const VIEW_MODES = [
  { value: 'class_group', label: 'Class group' },
  { value: 'teacher', label: 'Teacher' },
  { value: 'room', label: 'Room' },
  { value: 'course', label: 'Course' },
  { value: 'all', label: 'All' },
]

export function focusOptions(mode, draft) {
  switch (mode) {
    case 'teacher': return draft.teachers.map((t) => ({ value: t.id, label: t.name || t.id }))
    case 'room': return draft.rooms.map((r) => ({ value: r.id, label: `${r.id}${r.is_lab ? ' (lab)' : ''}` }))
    case 'class_group': return draft.class_groups.map((g) => ({ value: g.id, label: g.name || g.id }))
    case 'course': return draft.courses.map((c) => ({ value: c.id, label: `${c.subject} · ${c.id}` }))
    default: return []
  }
}

/** First sensible view for a scenario: a class group, else a teacher, else a room, else everything. */
export function defaultView(draft) {
  for (const mode of ['class_group', 'teacher', 'room']) {
    const opts = focusOptions(mode, draft)
    if (opts.length) return { mode, focus: opts[0].value }
  }
  return { mode: 'all', focus: null }
}

/** The view if it still points at an existing entity, otherwise the default view. */
export function validView(view, draft) {
  if (view.mode === 'all') return view
  return focusOptions(view.mode, draft).some((o) => o.value === view.focus) ? view : defaultView(draft)
}
