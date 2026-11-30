import {
  Alert, Badge, Button, Card, Group, List, Paper, Progress, RingProgress, SimpleGrid, Stack, Text, ThemeIcon, Title,
} from '@mantine/core'
import {
  IconAlertTriangle, IconBook, IconCircleCheck, IconDoor, IconExclamationCircle, IconUsers, IconUsersGroup,
} from '@tabler/icons-react'

import { ENTITY_META } from '../api/constants'
import { scenarioStats } from '../utils/validate'

function CountCard({ icon: Icon, label, value, color, onClick }) {
  return (
    <Paper withBorder p="md" onClick={onClick} style={{ cursor: 'pointer' }}>
      <Group justify="space-between" wrap="nowrap">
        <div>
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>{label}</Text>
          <Text fw={700} fz={28} lh={1.2}>{value}</Text>
        </div>
        <ThemeIcon size={44} radius="md" variant="light" color={color}><Icon size={24} /></ThemeIcon>
      </Group>
    </Paper>
  )
}

function Meter({ label, used, total, hint }) {
  const pct = total ? Math.round((used / total) * 100) : 0
  const color = !total ? 'gray' : pct > 100 ? 'red' : pct > 85 ? 'orange' : 'teal'
  return (
    <div>
      <Group justify="space-between" mb={4}>
        <Text size="sm" fw={500}>{label}</Text>
        <Text size="sm" c={pct > 100 ? 'red' : 'dimmed'}>{used} / {total} h {total ? `(${pct}%)` : ''}</Text>
      </Group>
      <Progress value={Math.min(pct, 100)} color={color} size="lg" radius="xl" />
      {hint && <Text size="xs" c="dimmed" mt={4}>{hint}</Text>}
    </div>
  )
}

export default function OverviewPanel({ draft, issues, onGoTo, onOptimize, optimizing }) {
  const stats = scenarioStats(draft)
  const errors = issues.filter((i) => i.level === 'error')
  const warnings = issues.filter((i) => i.level === 'warning')
  const readiness = errors.length ? 0 : warnings.length ? 70 : 100

  return (
    <Stack>
      <SimpleGrid cols={{ base: 2, md: 4 }}>
        <CountCard icon={IconUsers} label="Teachers" value={draft.teachers.length} color="indigo" onClick={() => onGoTo('teachers')} />
        <CountCard icon={IconDoor} label="Rooms" value={draft.rooms.length} color="grape" onClick={() => onGoTo('rooms')} />
        <CountCard icon={IconUsersGroup} label="Class groups" value={draft.class_groups.length} color="teal" onClick={() => onGoTo('class_groups')} />
        <CountCard icon={IconBook} label="Courses" value={draft.courses.length} color="orange" onClick={() => onGoTo('courses')} />
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, md: 3 }}>
        <Card style={{ gridColumn: 'span 1' }}>
          <Title order={5} mb="sm">Readiness</Title>
          <Group wrap="nowrap">
            <RingProgress size={110} thickness={10} roundCaps
                          sections={[{ value: readiness, color: errors.length ? 'red' : warnings.length ? 'yellow' : 'teal' }]}
                          label={<Text ta="center" fw={700}>{readiness}%</Text>} />
            <Stack gap={4}>
              <Text size="sm">
                {errors.length
                  ? `${errors.length} problem${errors.length > 1 ? 's' : ''} will stop the optimizer.`
                  : warnings.length ? 'Ready, with some warnings.' : 'Everything looks good.'}
              </Text>
              <Button size="xs" onClick={onOptimize} loading={!!optimizing} disabled={!draft.courses.length}>
                Optimize now
              </Button>
            </Stack>
          </Group>
        </Card>
        <Card style={{ gridColumn: 'span 2' }}>
          <Title order={5} mb="sm">Capacity</Title>
          <Stack gap="md">
            <Meter label="Course hours vs room periods" used={stats.totalHours} total={stats.roomSlots}
                   hint="Every course hour needs one room for one period." />
            <Meter label="Course hours vs teacher limits" used={stats.totalHours} total={stats.teacherCapacity}
                   hint="Sum of all teachers' weekly hour limits." />
            {stats.labHours > 0 && <Meter label="Lab hours vs lab periods" used={stats.labHours} total={stats.labSlots} />}
          </Stack>
        </Card>
      </SimpleGrid>

      <Card>
        <Group justify="space-between" mb="sm">
          <Title order={5}>Checks</Title>
          <Group gap={6}>
            {!!errors.length && <Badge color="red" variant="light">{errors.length} errors</Badge>}
            {!!warnings.length && <Badge color="yellow" variant="light">{warnings.length} warnings</Badge>}
          </Group>
        </Group>
        {!issues.length ? (
          <Alert color="teal" variant="light" icon={<IconCircleCheck size={18} />}>
            No problems found. The solver may still find the constraints too tight when courses compete for the same teachers or rooms.
          </Alert>
        ) : (
          <List spacing="xs" size="sm" center>
            {issues.map((i, n) => (
              <List.Item key={n}
                         icon={i.level === 'error'
                           ? <ThemeIcon color="red" size={22} radius="xl" variant="light"><IconExclamationCircle size={14} /></ThemeIcon>
                           : <ThemeIcon color="yellow" size={22} radius="xl" variant="light"><IconAlertTriangle size={14} /></ThemeIcon>}>
                <Group gap="xs" wrap="nowrap">
                  <Text size="sm">{i.message}</Text>
                  <Button size="compact-xs" variant="subtle" onClick={() => onGoTo(i.tab)}>
                    {ENTITY_META[i.tab]?.label || 'Fix'} →
                  </Button>
                </Group>
              </List.Item>
            ))}
          </List>
        )}
      </Card>
    </Stack>
  )
}
