import { useMemo, useState } from 'react'
import {
  ActionIcon, Badge, Button, Card, Center, Grid, Group, Menu, NavLink, Paper, ScrollArea, Select, Skeleton, Stack,
  Switch, Text, ThemeIcon, Title, Tooltip,
} from '@mantine/core'
import { modals } from '@mantine/modals'
import { notifications } from '@mantine/notifications'
import {
  IconArrowsDiff, IconCalendarOff, IconDownload, IconFileTypeCsv, IconJson, IconPlayerPlay, IconPrinter, IconTrash,
} from '@tabler/icons-react'

import { download, scheduleToCsv, slug } from '../utils/export'
import ScheduleSummary from './ScheduleSummary.jsx'
import { defaultView, validView } from '../utils/timetable'
import TimetableView, { ViewControls } from './TimetableView.jsx'

// Backend names look like "Schedule 3 - 2026-11-29 19:53" (UTC); show the short name with local time instead.
const runName = (s) => s.name.replace(/ - .*/, '')
const fmtDate = (iso) => (iso ? new Date(iso + (iso.endsWith('Z') ? '' : 'Z')).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '')

export default function SchedulesPanel({
  scenarioName, draft, schedules, loading, selectedId, onSelect, onDelete, onOptimize, optimizing,
}) {
  const [rawView, setView] = useState(() => defaultView(draft))
  // Falls back to a default if the focused entity was renamed or deleted.
  const view = validView(rawView, draft)
  const [compare, setCompare] = useState(false)
  const [compareId, setCompareId] = useState(null)

  const ordered = useMemo(() => [...schedules].sort((a, b) => b.id - a.id), [schedules])
  const selected = ordered.find((s) => s.id === selectedId) || ordered[0]
  const other = compare ? ordered.find((s) => s.id === compareId && s.id !== selected?.id) : null

  const remove = (s) => modals.openConfirmModal({
    title: `Delete “${runName(s)}”?`,
    children: <Text size="sm">The saved schedule is removed permanently.</Text>,
    labels: { confirm: 'Delete', cancel: 'Cancel' },
    confirmProps: { color: 'red' },
    onConfirm: async () => {
      try { await onDelete(s.id) } catch (e) { notifications.show({ color: 'red', title: 'Delete failed', message: e.message }) }
    },
  })

  if (loading) return <Skeleton h={420} radius="md" />

  if (!ordered.length) {
    return (
      <Paper withBorder p="xl">
        <Center>
          <Stack align="center" gap="xs" ta="center" maw={420}>
            <ThemeIcon size={56} radius="xl" variant="light"><IconCalendarOff size={30} /></ThemeIcon>
            <Title order={4}>No schedules yet</Title>
            <Text size="sm" c="dimmed">Run the optimizer to generate a timetable. Each run is saved here so you can compare results.</Text>
            <Button mt="xs" leftSection={<IconPlayerPlay size={16} />} onClick={onOptimize} loading={!!optimizing}
                    disabled={!draft.courses.length}>
              Optimize
            </Button>
          </Stack>
        </Center>
      </Paper>
    )
  }

  const base = `${slug(scenarioName)}-${slug(runName(selected))}`

  return (
    <Grid gutter="md">
      <Grid.Col span={{ base: 12, md: 3 }} className="no-print">
        <Card p="xs">
          <Text size="xs" fw={600} c="dimmed" tt="uppercase" px="xs" py={6}>Saved runs ({ordered.length})</Text>
          <ScrollArea.Autosize mah={560}>
            {ordered.map((s) => (
              <NavLink key={s.id} active={s.id === selected.id} onClick={() => onSelect(s.id)}
                       label={<Text size="sm" fw={500} lineClamp={1}>{runName(s)}</Text>}
                       description={
                         <Group gap={6} mt={2}>
                           <Text size="xs" c="dimmed">{fmtDate(s.created_at)}</Text>
                           <Badge size="xs" variant="light" color={s.stats?.status === 'optimal' ? 'teal' : 'blue'}>{s.stats?.status || s.status}</Badge>
                           {s.objective_value != null && <Text size="xs" c="dimmed">score {s.objective_value}</Text>}
                         </Group>
                       }
                       rightSection={
                         <Tooltip label="Delete run">
                           <ActionIcon size="sm" variant="subtle" color="red" onClick={(e) => { e.stopPropagation(); remove(s) }} aria-label="Delete run">
                             <IconTrash size={14} />
                           </ActionIcon>
                         </Tooltip>
                       } />
            ))}
          </ScrollArea.Autosize>
        </Card>
      </Grid.Col>

      <Grid.Col span={{ base: 12, md: 9 }}>
        <Stack>
          <Group justify="space-between" wrap="wrap">
            <div>
              <Title order={4}>{runName(selected)}</Title>
              <Text size="sm" c="dimmed">Generated {fmtDate(selected.created_at)}</Text>
            </div>
            <Group gap="xs" className="no-print">
              <Switch label="Compare" checked={compare} disabled={ordered.length < 2}
                      onChange={(e) => { setCompare(e.currentTarget.checked); setCompareId(ordered.find((s) => s.id !== selected.id)?.id ?? null) }} />
              <Menu shadow="md" position="bottom-end">
                <Menu.Target><Button variant="default" leftSection={<IconDownload size={16} />}>Export</Button></Menu.Target>
                <Menu.Dropdown>
                  <Menu.Item leftSection={<IconFileTypeCsv size={16} />} onClick={() => download(`${base}.csv`, scheduleToCsv(selected.schedule), 'text/csv')}>CSV (spreadsheet)</Menu.Item>
                  <Menu.Item leftSection={<IconJson size={16} />} onClick={() => download(`${base}.json`, JSON.stringify(selected, null, 2))}>JSON</Menu.Item>
                  <Menu.Item leftSection={<IconPrinter size={16} />} onClick={() => window.print()}>Print current view</Menu.Item>
                </Menu.Dropdown>
              </Menu>
            </Group>
          </Group>

          {!compare && <ScheduleSummary schedule={selected} draft={draft} />}

          <Card>
            <Group justify="space-between" mb="md" wrap="wrap" gap="sm">
              <ViewControls mode={view.mode} focus={view.focus} draft={draft} onChange={setView} />
              {compare && (
                <Group gap="xs" className="no-print">
                  <IconArrowsDiff size={16} />
                  <Select size="xs" w={240} placeholder="Compare with…" value={compareId ? String(compareId) : null}
                          data={ordered.filter((s) => s.id !== selected.id).map((s) => ({ value: String(s.id), label: `${runName(s)} · ${fmtDate(s.created_at)}` }))}
                          onChange={(v) => setCompareId(v ? Number(v) : null)} />
                </Group>
              )}
            </Group>
            {compare && other ? (
              <Grid>
                <Grid.Col span={12}>
                  <Text fw={600} size="sm" mb={6}>{runName(selected)} <Text span c="dimmed" size="xs">score {selected.objective_value ?? '—'}</Text></Text>
                  <TimetableView entries={selected.schedule} draft={draft} mode={view.mode} focus={view.focus} compareTo={other.schedule} />
                </Grid.Col>
                <Grid.Col span={12}>
                  <Text fw={600} size="sm" mb={6}>{runName(other)} <Text span c="dimmed" size="xs">score {other.objective_value ?? '—'}</Text></Text>
                  <TimetableView entries={other.schedule} draft={draft} mode={view.mode} focus={view.focus} compareTo={selected.schedule} />
                </Grid.Col>
                <Grid.Col span={12}>
                  <Text size="xs" c="dimmed">Cells with an orange dashed outline differ between the two runs.</Text>
                </Grid.Col>
              </Grid>
            ) : (
              <TimetableView entries={selected.schedule} draft={draft} mode={view.mode} focus={view.focus} />
            )}
          </Card>
        </Stack>
      </Grid.Col>
    </Grid>
  )
}
