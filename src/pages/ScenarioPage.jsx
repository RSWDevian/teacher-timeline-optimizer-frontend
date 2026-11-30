import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ActionIcon, Alert, Badge, Button, Container, Group, Kbd, Menu, Skeleton, Stack, Tabs, Text, Textarea, TextInput,
  Tooltip,
} from '@mantine/core'
import { useHotkeys, useWindowEvent } from '@mantine/hooks'
import { modals } from '@mantine/modals'
import { notifications } from '@mantine/notifications'
import {
  IconAdjustmentsHorizontal, IconArrowBackUp, IconBook, IconCalendarStats, IconChevronDown, IconDeviceFloppy, IconDoor,
  IconDownload, IconLayoutDashboard, IconPencil, IconPlayerPlay, IconTrash, IconUsers, IconUsersGroup,
} from '@tabler/icons-react'

import { api } from '../api/client'
import EntityManager from '../components/entities/EntityManager.jsx'
import OptimizeModal from '../components/OptimizeModal.jsx'
import OverviewPanel from '../components/OverviewPanel.jsx'
import PreferencesForm from '../components/PreferencesForm.jsx'
import SchedulesPanel from '../components/SchedulesPanel.jsx'
import { useScenarioList } from '../hooks/ScenarioListContext.jsx'
import { useScenario } from '../hooks/useScenario'
import { download, slug } from '../utils/export'
import { validateScenario } from '../utils/validate'
import NotFound from './NotFound.jsx'

const TABS = [
  { value: 'overview', label: 'Overview', icon: IconLayoutDashboard },
  { value: 'teachers', label: 'Teachers', icon: IconUsers, count: true },
  { value: 'rooms', label: 'Rooms', icon: IconDoor, count: true },
  { value: 'class_groups', label: 'Class groups', icon: IconUsersGroup, count: true },
  { value: 'courses', label: 'Courses', icon: IconBook, count: true },
  { value: 'preferences', label: 'Preferences', icon: IconAdjustmentsHorizontal },
  { value: 'schedules', label: 'Schedules', icon: IconCalendarStats },
]

function TitleEditor({ draft, update }) {
  const [editing, setEditing] = useState(false)
  if (editing) {
    return (
      <Stack gap={6} maw={560} w="100%">
        <TextInput size="md" value={draft.name} autoFocus aria-label="Scenario name"
                   onChange={(e) => update({ name: e.currentTarget.value })}
                   onKeyDown={(e) => e.key === 'Enter' && setEditing(false)} />
        <Textarea placeholder="Description" autosize minRows={1} value={draft.description}
                  onChange={(e) => update({ description: e.currentTarget.value })} aria-label="Description" />
        <Group><Button size="xs" variant="light" onClick={() => setEditing(false)}>Done</Button></Group>
      </Stack>
    )
  }
  return (
    <div style={{ minWidth: 0 }}>
      <Group gap={6} wrap="nowrap">
        <Text fw={700} fz={24} lineClamp={1}>{draft.name}</Text>
        <Tooltip label="Rename">
          <ActionIcon variant="subtle" color="gray" onClick={() => setEditing(true)} aria-label="Rename scenario"><IconPencil size={16} /></ActionIcon>
        </Tooltip>
      </Group>
      <Text c="dimmed" size="sm" lineClamp={1}>{draft.description || 'No description'}</Text>
    </div>
  )
}

export default function ScenarioPage() {
  const { id, tab = 'overview' } = useParams()
  const navigate = useNavigate()
  const { refresh: refreshList } = useScenarioList()
  const sc = useScenario(id)
  const { draft, dirty, saving, optimizing } = sc
  const [selectedSchedule, setSelectedSchedule] = useState(null)

  const issues = useMemo(() => (draft ? validateScenario(draft) : []), [draft])
  const errorsByTab = useMemo(() => {
    const m = {}
    for (const i of issues) if (i.level === 'error') m[i.tab] = (m[i.tab] || 0) + 1
    return m
  }, [issues])

  const goTo = (t) => navigate(`/scenarios/${id}/${t}`)

  const save = async () => {
    if (!dirty) return
    try {
      await sc.save()
      refreshList()
      notifications.show({ color: 'teal', message: 'Scenario saved' })
    } catch (e) {
      notifications.show({ color: 'red', title: 'Save failed', message: e.message, autoClose: 8000 })
    }
  }

  const optimize = async () => {
    const errors = issues.filter((i) => i.level === 'error')
    const run = async () => {
      try {
        const job = await sc.optimize()
        refreshList()
        const r = job.result || {}
        if (r.status === 'success') {
          setSelectedSchedule(job.schedule_id)
          notifications.show({
            color: 'teal', title: 'Timetable ready',
            message: `${r.stats?.status === 'optimal' ? 'Optimal' : 'Feasible'} schedule in ${r.stats?.solve_time_seconds ?? '?'}s${r.violations?.length ? ` — ${r.violations.length} checker violations!` : ''}`,
          })
          goTo('schedules')
        } else {
          modals.open({
            title: 'No timetable possible',
            children: (
              <Stack>
                <Text size="sm">The solver could not satisfy every rule. Details:</Text>
                <Stack gap={4}>
                  {String(r.message || 'Unknown reason').split(' | ').map((m, i) => (
                    <Alert key={i} color="red" variant="light" p="xs"><Text size="sm">{m}</Text></Alert>
                  ))}
                </Stack>
                <Text size="sm" c="dimmed">Try relaxing availability, raising hour limits, adding rooms, or reducing course hours.</Text>
                <Group justify="flex-end"><Button onClick={() => modals.closeAll()}>OK</Button></Group>
              </Stack>
            ),
          })
        }
      } catch (e) {
        if (e.status !== -1) notifications.show({ color: 'red', title: 'Optimization failed', message: e.message, autoClose: 8000 })
        else notifications.show({ color: 'gray', message: 'Stopped waiting. The run may still finish and appear under Schedules.' })
      }
    }
    if (errors.length) {
      modals.openConfirmModal({
        title: 'This scenario has problems',
        children: <Text size="sm">{errors.length} check{errors.length > 1 ? 's' : ''} failed (see Overview). The optimizer will most likely report it as impossible. Run anyway?</Text>,
        labels: { confirm: 'Run anyway', cancel: 'Review problems' },
        onCancel: () => goTo('overview'),
        onConfirm: run,
      })
    } else {
      run()
    }
  }

  const discard = () => modals.openConfirmModal({
    title: 'Discard unsaved changes?',
    children: <Text size="sm">All edits since the last save will be lost.</Text>,
    labels: { confirm: 'Discard', cancel: 'Keep editing' },
    confirmProps: { color: 'red' },
    onConfirm: sc.discard,
  })

  const remove = () => modals.openConfirmModal({
    title: `Delete “${sc.saved?.name}”?`,
    children: <Text size="sm">The scenario and all its saved schedules will be deleted permanently.</Text>,
    labels: { confirm: 'Delete scenario', cancel: 'Cancel' },
    confirmProps: { color: 'red' },
    onConfirm: async () => {
      try {
        await api.deleteScenario(id)
        await refreshList()
        navigate('/')
      } catch (e) { notifications.show({ color: 'red', title: 'Delete failed', message: e.message }) }
    },
  })

  useHotkeys([['mod+S', () => save()]], [])
  useWindowEvent('beforeunload', (e) => {
    if (dirty) { e.preventDefault(); e.returnValue = '' }
  })

  if (sc.error) {
    return sc.error.status === 404
      ? <NotFound message={`Scenario ${id} was not found.`} />
      : <Container py="xl"><Alert color="red" title="Could not load scenario">{sc.error.message}</Alert></Container>
  }
  if (sc.loading || !draft) {
    return (
      <Container size="xl" py="md">
        <Skeleton h={48} w={320} mb="md" />
        <Skeleton h={36} mb="md" />
        <Skeleton h={360} />
      </Container>
    )
  }

  return (
    <Container size="xl" py="md">
      <Group justify="space-between" align="flex-start" mb="md" wrap="wrap" gap="md">
        <TitleEditor draft={draft} update={sc.update} />
        <Group gap="xs" className="no-print">
          {dirty && <Badge color="yellow" variant="light" size="lg">Unsaved changes</Badge>}
          {dirty && (
            <Tooltip label="Discard changes"><ActionIcon variant="default" size="lg" onClick={discard} aria-label="Discard changes"><IconArrowBackUp size={18} /></ActionIcon></Tooltip>
          )}
          <Tooltip label={<Group gap={4}>Save <Kbd size="xs">⌘</Kbd><Kbd size="xs">S</Kbd></Group>}>
            <Button variant="default" leftSection={<IconDeviceFloppy size={16} />} onClick={save} loading={saving} disabled={!dirty}>
              Save
            </Button>
          </Tooltip>
          <Button leftSection={<IconPlayerPlay size={16} />} onClick={optimize} loading={!!optimizing}
                  disabled={!draft.courses.length} variant="gradient" gradient={{ from: 'indigo', to: 'violet', deg: 135 }}>
            Optimize
          </Button>
          <Menu position="bottom-end" shadow="md">
            <Menu.Target>
              <ActionIcon variant="default" size="lg" aria-label="More actions"><IconChevronDown size={18} /></ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item leftSection={<IconDownload size={15} />}
                         onClick={() => download(`${slug(draft.name)}.json`, JSON.stringify(draft, null, 2))}>
                Export scenario JSON
              </Menu.Item>
              <Menu.Divider />
              <Menu.Item color="red" leftSection={<IconTrash size={15} />} onClick={remove}>Delete scenario</Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
      </Group>

      <Tabs value={TABS.some((t) => t.value === tab) ? tab : 'overview'} onChange={(t) => goTo(t)} keepMounted={false}>
        <Tabs.List mb="md" className="no-print" style={{ flexWrap: 'nowrap', overflowX: 'auto', overflowY: 'hidden' }}>
          {TABS.map((t) => {
            const errs = errorsByTab[t.value]
            const right = t.value === 'schedules'
              ? (sc.schedules.length ? <Badge size="xs" variant="light" circle>{sc.schedules.length}</Badge> : null)
              : errs ? <Badge size="xs" color="red" circle>{errs}</Badge>
              : t.count ? <Badge size="xs" variant="light" color="gray" circle>{draft[t.value].length}</Badge> : null
            return (
              <Tabs.Tab key={t.value} value={t.value} leftSection={<t.icon size={16} stroke={1.6} />} rightSection={right}
                        style={{ whiteSpace: 'nowrap' }}>
                {t.label}
              </Tabs.Tab>
            )
          })}
        </Tabs.List>

        <Tabs.Panel value="overview">
          <OverviewPanel draft={draft} issues={issues} onGoTo={goTo} onOptimize={optimize} optimizing={optimizing} />
        </Tabs.Panel>
        {['teachers', 'rooms', 'class_groups', 'courses'].map((k) => (
          <Tabs.Panel key={k} value={k}>
            <EntityManager entityKey={k} draft={draft} upsertEntity={sc.upsertEntity} removeEntity={sc.removeEntity} />
          </Tabs.Panel>
        ))}
        <Tabs.Panel value="preferences">
          <PreferencesForm preferences={draft.preferences} onChange={(p) => sc.update({ preferences: p })} />
        </Tabs.Panel>
        <Tabs.Panel value="schedules">
          <SchedulesPanel scenarioName={draft.name} draft={draft} schedules={sc.schedules} loading={sc.schedulesLoading}
                          selectedId={selectedSchedule} onSelect={setSelectedSchedule} onDelete={sc.deleteSchedule}
                          onOptimize={optimize} optimizing={optimizing} />
        </Tabs.Panel>
      </Tabs>

      <OptimizeModal optimizing={optimizing} timeLimit={draft.preferences.time_limit_seconds} onCancel={sc.cancelOptimize} />
    </Container>
  )
}
