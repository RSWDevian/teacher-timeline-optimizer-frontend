import { useMemo } from 'react'
import { Badge, Group, ScrollArea, Select, SegmentedControl, Stack, Text, Tooltip } from '@mantine/core'

import { DAYS, DAY_LABELS, PERIODS } from '../api/constants'
import { courseColors } from '../theme'
import { periodNumber } from '../utils/export'
import { focusOptions, VIEW_MODES } from '../utils/timetable'

const cellKey = (day, p) => `${day}|${p}`
const entrySig = (e) => `${e.course}/${e.teacher}/${e.room}`

function groupByCell(entries, mode, focus) {
  const map = new Map()
  for (const e of entries) {
    if (mode !== 'all' && focus && e[mode] !== focus) continue
    const k = cellKey(e.day, periodNumber(e.period))
    if (!map.has(k)) map.set(k, [])
    map.get(k).push(e)
  }
  return map
}

/** Controlled view: parent owns `mode` and `focus` so two grids can stay in sync (compare mode). */
export function ViewControls({ mode, focus, draft, onChange }) {
  const opts = focusOptions(mode, draft)
  return (
    <Group gap="sm" wrap="wrap" className="no-print">
      <SegmentedControl size="xs" data={VIEW_MODES} value={mode}
                        onChange={(m) => onChange({ mode: m, focus: focusOptions(m, draft)[0]?.value ?? null })} />
      {mode !== 'all' && (
        <Select size="xs" w={220} data={opts} value={focus} searchable allowDeselect={false}
                placeholder={`Choose ${mode.replace('_', ' ')}`} nothingFoundMessage="Nothing here"
                onChange={(f) => onChange({ mode, focus: f })} aria-label="Focus entity" />
      )}
    </Group>
  )
}

export default function TimetableView({ entries, draft, mode, focus, compareTo }) {
  const lookups = useMemo(() => ({
    course: Object.fromEntries(draft.courses.map((c) => [c.id, c])),
    teacher: Object.fromEntries(draft.teachers.map((t) => [t.id, t])),
    group: Object.fromEntries(draft.class_groups.map((g) => [g.id, g])),
    color: courseColors(draft.courses),
  }), [draft])

  const cells = useMemo(() => groupByCell(entries, mode, focus), [entries, mode, focus])
  const otherCells = useMemo(() => (compareTo ? groupByCell(compareTo, mode, focus) : null), [compareTo, mode, focus])

  const used = useMemo(() => {
    const ids = new Set()
    cells.forEach((list) => list.forEach((e) => ids.add(e.course)))
    return [...ids].sort()
  }, [cells])

  const isChanged = (k) => {
    if (!otherCells) return false
    const a = (cells.get(k) || []).map(entrySig).sort().join(',')
    const b = (otherCells.get(k) || []).map(entrySig).sort().join(',')
    return a !== b
  }

  const chipLines = (e) => {
    const c = lookups.course[e.course]
    const lines = []
    if (mode !== 'teacher') lines.push(lookups.teacher[e.teacher]?.name || e.teacher)
    if (mode !== 'room') lines.push(e.room)
    if (mode !== 'class_group' && e.class_group) lines.push(lookups.group[e.class_group]?.name || e.class_group)
    return { title: c ? c.subject : e.course, sub: lines.join(' · ') }
  }

  return (
    <Stack gap="sm">
      <ScrollArea type="auto" offsetScrollbars>
        <table className="tt-grid">
          <thead>
            <tr>
              <th className="tt-rowhead" />
              {DAYS.map((d) => <th key={d}><span title={DAY_LABELS[d]}>{d}</span></th>)}
            </tr>
          </thead>
          <tbody>
            {PERIODS.map((p) => (
              <tr key={p}>
                <th className="tt-rowhead">Period {p}</th>
                {DAYS.map((d) => {
                  const k = cellKey(d, p)
                  const list = cells.get(k) || []
                  return (
                    <td key={k} className={`tt-cell${isChanged(k) ? ' tt-changed' : ''}`}>
                      {list.map((e, i) => {
                        const color = lookups.color(e.course)
                        const { title, sub } = chipLines(e)
                        return (
                          <Tooltip key={i} multiline w={240}
                                   label={`${title} (${e.course}) — ${lookups.teacher[e.teacher]?.name || e.teacher}, room ${e.room}${e.class_group ? `, ${lookups.group[e.class_group]?.name || e.class_group}` : ''}`}>
                            <div className="tt-chip" style={{
                              '--chip-bg': `var(--mantine-color-${color}-light)`,
                              '--chip-accent': `var(--mantine-color-${color}-filled)`,
                            }}>
                              <Text size="xs" fw={600} lineClamp={1}>{title}</Text>
                              <Text size="10px" c="dimmed" lineClamp={1}>{sub}</Text>
                            </div>
                          </Tooltip>
                        )
                      })}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollArea>
      {used.length > 0 && (
        <Group gap={6}>
          {used.map((id) => (
            <Badge key={id} variant="light" color={lookups.color(id)} size="sm" tt="none">
              {lookups.course[id]?.subject || id} · {id}
            </Badge>
          ))}
        </Group>
      )}
      {!entries.length && <Text c="dimmed" size="sm">This schedule has no entries.</Text>}
    </Stack>
  )
}
