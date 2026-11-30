import { Button, Group, Input, ScrollArea, Text } from '@mantine/core'

import { DAYS, PERIODS } from '../api/constants'
import { blockedSlots, toAvailability } from '../utils/availability'

export default function AvailabilityPicker({ value, onChange, label = 'Availability', description, error }) {
  const blocked = blockedSlots(value)
  const set = (next) => onChange(toAvailability(next))
  const toggle = (k) => {
    const next = new Set(blocked)
    if (next.has(k)) next.delete(k)
    else next.add(k)
    set(next)
  }
  const toggleDay = (d) => {
    const keys = PERIODS.map((p) => `${d}-${p}`)
    const allBlocked = keys.every((k) => blocked.has(k))
    const next = new Set(blocked)
    keys.forEach((k) => (allBlocked ? next.delete(k) : next.add(k)))
    set(next)
  }
  const togglePeriod = (p) => {
    const keys = DAYS.map((d) => `${d}-${p}`)
    const allBlocked = keys.every((k) => blocked.has(k))
    const next = new Set(blocked)
    keys.forEach((k) => (allBlocked ? next.delete(k) : next.add(k)))
    set(next)
  }
  const free = DAYS.length * PERIODS.length - blocked.size

  return (
    <Input.Wrapper label={label} description={description} error={error}>
      <ScrollArea type="auto" offsetScrollbars mt={6}>
        <table className="av-grid" role="grid" aria-label={label}>
          <thead>
            <tr>
              <th />
              {DAYS.map((d) => (
                <th key={d}>
                  <Text size="xs" fw={600} c="dimmed" className="av-head" onClick={() => toggleDay(d)}
                        title={`Toggle all of ${d}`}>{d}</Text>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERIODS.map((p) => (
              <tr key={p}>
                <th>
                  <Text size="xs" fw={600} c="dimmed" className="av-head" pr={4} onClick={() => togglePeriod(p)}
                        title={`Toggle period ${p} on every day`}>P{p}</Text>
                </th>
                {DAYS.map((d) => {
                  const k = `${d}-${p}`
                  const isFree = !blocked.has(k)
                  return (
                    <td key={k}>
                      <button type="button" className="av-cell" data-free={isFree} onClick={() => toggle(k)}
                              aria-pressed={isFree} aria-label={`${d} period ${p}: ${isFree ? 'available' : 'blocked'}`}>
                        {isFree ? 'Free' : 'Off'}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollArea>
      <Group justify="space-between" mt={4} gap="xs">
        <Text size="xs" c={free ? 'dimmed' : 'red'}>
          {free} of {DAYS.length * PERIODS.length} periods available. Click a cell, a day or a period to toggle.
        </Text>
        <Group gap={4}>
          <Button size="compact-xs" variant="subtle" onClick={() => set(new Set())}>All free</Button>
          <Button size="compact-xs" variant="subtle" color="gray"
                  onClick={() => set(new Set(DAYS.flatMap((d) => PERIODS.map((pp) => `${d}-${pp}`))))}>
            Clear
          </Button>
        </Group>
      </Group>
    </Input.Wrapper>
  )
}
