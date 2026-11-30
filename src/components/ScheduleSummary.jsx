import { Alert, Badge, Card, Group, List, Progress, SimpleGrid, Stack, Text, Tooltip } from '@mantine/core'
import { IconAlertTriangle, IconShieldCheck } from '@tabler/icons-react'

import { SLOTS_PER_WEEK } from '../api/constants'

function Kpi({ label, value, hint }) {
  return (
    <div>
      <Text size="xs" c="dimmed" tt="uppercase" fw={600}>{label}</Text>
      <Tooltip label={hint} disabled={!hint}><Text component="div" fw={700} size="xl">{value}</Text></Tooltip>
    </div>
  )
}

export default function ScheduleSummary({ schedule, draft }) {
  const entries = schedule.schedule || []
  const stats = schedule.stats || {}
  const violations = stats.violations
  const load = {}
  for (const e of entries) load[e.teacher] = (load[e.teacher] || 0) + 1
  const roomUse = {}
  for (const e of entries) roomUse[e.room] = (roomUse[e.room] || 0) + 1
  const teachers = draft.teachers.filter((t) => load[t.id] || t.max_hours_per_week)
  const busiest = Math.max(0, ...Object.values(load))

  return (
    <Stack>
      <Card>
        <SimpleGrid cols={{ base: 2, sm: 4 }}>
          <Kpi label="Result" value={<Badge size="lg" variant="light" color={stats.status === 'optimal' ? 'teal' : 'blue'}>{stats.status || schedule.status}</Badge>}
               hint={stats.status === 'optimal' ? 'Proven best for the chosen weights' : 'Good schedule found within the time limit; may not be the best possible'} />
          <Kpi label="Score" value={schedule.objective_value ?? '—'} hint="Weighted penalty; lower is better" />
          <Kpi label="Solve time" value={stats.solve_time_seconds != null ? `${stats.solve_time_seconds}s` : '—'} />
          <Kpi label="Sessions" value={entries.length} hint={`Busiest teacher: ${busiest}h`} />
        </SimpleGrid>
        {Array.isArray(violations) && (
          violations.length ? (
            <Alert mt="md" color="red" variant="light" icon={<IconAlertTriangle size={18} />} title="Checker found rule violations">
              <List size="sm">{violations.map((v, i) => <List.Item key={i}>{v}</List.Item>)}</List>
            </Alert>
          ) : (
            <Group gap={6} mt="md">
              <IconShieldCheck size={18} color="var(--mantine-color-teal-6)" />
              <Text size="sm" c="dimmed">Independent checker: every hard rule is satisfied.</Text>
            </Group>
          )
        )}
      </Card>
      <SimpleGrid cols={{ base: 1, md: 2 }}>
        <Card>
          <Text fw={600} mb="sm">Teacher workload</Text>
          <Stack gap="xs">
            {teachers.map((t) => {
              const h = load[t.id] || 0
              const pct = t.max_hours_per_week ? (h / t.max_hours_per_week) * 100 : 0
              return (
                <div key={t.id}>
                  <Group justify="space-between"><Text size="sm">{t.name}</Text><Text size="xs" c="dimmed">{h} / {t.max_hours_per_week} h</Text></Group>
                  <Progress value={Math.min(pct, 100)} color={pct > 100 ? 'red' : pct > 85 ? 'orange' : 'indigo'} size="sm" />
                </div>
              )
            })}
            {!teachers.length && <Text size="sm" c="dimmed">No teachers.</Text>}
          </Stack>
        </Card>
        <Card>
          <Text fw={600} mb="sm">Room usage</Text>
          <Stack gap="xs">
            {draft.rooms.map((r) => {
              const u = roomUse[r.id] || 0
              return (
                <div key={r.id}>
                  <Group justify="space-between"><Text size="sm">{r.id}{r.is_lab ? ' · lab' : ''}</Text><Text size="xs" c="dimmed">{u} / {SLOTS_PER_WEEK} periods</Text></Group>
                  <Progress value={(u / SLOTS_PER_WEEK) * 100} color={r.is_lab ? 'grape' : 'teal'} size="sm" />
                </div>
              )
            })}
            {!draft.rooms.length && <Text size="sm" c="dimmed">No rooms.</Text>}
          </Stack>
        </Card>
      </SimpleGrid>
    </Stack>
  )
}
