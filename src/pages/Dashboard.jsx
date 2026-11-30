import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ActionIcon, Alert, Badge, Button, Card, Center, Container, FileButton, Group, Menu, Modal, Paper,
  SimpleGrid, Skeleton, Stack, Text, TextInput, Textarea, ThemeIcon, Title,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { modals } from '@mantine/modals'
import { notifications } from '@mantine/notifications'
import {
  IconBook, IconCalendarPlus, IconCopy, IconDots, IconDownload, IconDoor, IconFlask, IconPlus,
  IconSearch, IconTrash, IconUpload, IconUsers, IconUsersGroup,
} from '@tabler/icons-react'

import { api } from '../api/client'
import { blankScenario, DEMO_SCENARIO } from '../api/constants'
import { useScenarioList } from '../hooks/ScenarioListContext.jsx'
import { download, slug } from '../utils/export'

const notifyError = (title, e) => notifications.show({ color: 'red', title, message: e.message })

function Stat({ icon: Icon, value, label }) {
  return (
    <Group gap={6} wrap="nowrap">
      <Icon size={15} stroke={1.6} color="var(--mantine-color-dimmed)" />
      <Text size="sm"><b>{value}</b> <Text span c="dimmed" size="sm">{label}</Text></Text>
    </Group>
  )
}

function ScenarioCard({ s, onOpen, onDuplicate, onExport, onDelete }) {
  return (
    <Card className="scenario-card" onClick={onOpen} style={{ cursor: 'pointer' }}>
      <Group justify="space-between" align="flex-start" wrap="nowrap" mb={6}>
        <Text fw={600} size="lg" lineClamp={1}>{s.name}</Text>
        <Menu position="bottom-end" withinPortal shadow="md">
          <Menu.Target>
            <ActionIcon variant="subtle" color="gray" onClick={(e) => e.stopPropagation()} aria-label="Scenario actions">
              <IconDots size={18} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown onClick={(e) => e.stopPropagation()}>
            <Menu.Item leftSection={<IconCopy size={15} />} onClick={onDuplicate}>Duplicate</Menu.Item>
            <Menu.Item leftSection={<IconDownload size={15} />} onClick={onExport}>Export JSON</Menu.Item>
            <Menu.Divider />
            <Menu.Item color="red" leftSection={<IconTrash size={15} />} onClick={onDelete}>Delete</Menu.Item>
          </Menu.Dropdown>
        </Menu>
      </Group>
      <Text size="sm" c="dimmed" lineClamp={2} mih={40}>{s.description || 'No description'}</Text>
      <SimpleGrid cols={2} spacing={6} mt="md">
        <Stat icon={IconUsers} value={s.counts.teachers} label="teachers" />
        <Stat icon={IconDoor} value={s.counts.rooms} label="rooms" />
        <Stat icon={IconUsersGroup} value={s.counts.class_groups} label="groups" />
        <Stat icon={IconBook} value={s.counts.courses} label="courses" />
      </SimpleGrid>
      <Group justify="space-between" mt="md">
        <Text size="xs" c="dimmed">
          {s.created_at ? `Created ${new Date(s.created_at + 'Z').toLocaleDateString()}` : ''}
        </Text>
        <Badge variant="light" size="sm">#{s.id}</Badge>
      </Group>
    </Card>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { scenarios, loading, error, refresh } = useScenarioList()
  const [query, setQuery] = useState('')
  const [createOpen, createModal] = useDisclosure(false)
  const [form, setForm] = useState({ name: '', description: '' })
  const [busy, setBusy] = useState(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? scenarios.filter((s) => `${s.name} ${s.description}`.toLowerCase().includes(q)) : scenarios
  }, [scenarios, query])

  const create = async (data, key) => {
    setBusy(key)
    try {
      const created = await api.createScenario(data)
      await refresh()
      notifications.show({ color: 'teal', title: 'Scenario created', message: created.name })
      navigate(`/scenarios/${created.id}`)
    } catch (e) {
      notifyError('Could not create scenario', e)
    } finally {
      setBusy(null)
    }
  }

  const duplicate = async (s) => {
    try {
      const full = await api.getScenario(s.id)
      await create({ ...full, name: `${full.name} (copy)` }, 'dup')
    } catch (e) { notifyError('Could not duplicate', e) }
  }

  const exportScenario = async (s) => {
    try {
      const full = await api.getScenario(s.id)
      const { id: _id, created_at: _c, counts: _n, ...data } = full
      download(`${slug(full.name)}.json`, JSON.stringify(data, null, 2))
    } catch (e) { notifyError('Export failed', e) }
  }

  const remove = (s) => modals.openConfirmModal({
    title: `Delete “${s.name}”?`,
    children: <Text size="sm">This deletes the scenario and all of its saved schedules. This cannot be undone.</Text>,
    labels: { confirm: 'Delete scenario', cancel: 'Cancel' },
    confirmProps: { color: 'red' },
    onConfirm: async () => {
      try {
        await api.deleteScenario(s.id)
        await refresh()
        notifications.show({ color: 'gray', message: `Deleted “${s.name}”` })
      } catch (e) { notifyError('Delete failed', e) }
    },
  })

  const importFile = async (file) => {
    if (!file) return
    try {
      const data = JSON.parse(await file.text())
      if (typeof data !== 'object' || Array.isArray(data)) throw new Error('Expected a scenario object.')
      await create({ ...blankScenario(), ...data, name: data.name || file.name.replace(/\.json$/i, '') }, 'import')
    } catch (e) {
      notifyError('Import failed', e)
    }
  }

  return (
    <Container size="xl" py="md">
      <Group justify="space-between" align="flex-end" mb="lg" wrap="wrap" gap="md">
        <div>
          <Title order={2}>Scenarios</Title>
          <Text c="dimmed" size="sm">Each scenario holds teachers, rooms, class groups and courses. Optimize one to generate a timetable.</Text>
        </div>
        <Group gap="xs">
          <FileButton onChange={importFile} accept="application/json,.json">
            {(props) => (
              <Button {...props} variant="default" leftSection={<IconUpload size={16} />} loading={busy === 'import'}>
                Import
              </Button>
            )}
          </FileButton>
          <Button variant="light" leftSection={<IconFlask size={16} />} loading={busy === 'demo'}
                  onClick={() => create(DEMO_SCENARIO, 'demo')}>
            Load demo
          </Button>
          <Button leftSection={<IconPlus size={16} />} onClick={() => { setForm({ name: '', description: '' }); createModal.open() }}>
            New scenario
          </Button>
        </Group>
      </Group>

      {error && (
        <Alert color="red" title="Could not load scenarios" mb="md">
          {error}
          <Button size="xs" variant="white" color="red" ml="sm" onClick={refresh}>Retry</Button>
        </Alert>
      )}

      {scenarios.length > 3 && (
        <TextInput placeholder="Search scenarios…" leftSection={<IconSearch size={16} />} mb="md" maw={360}
                   value={query} onChange={(e) => setQuery(e.currentTarget.value)} />
      )}

      {loading ? (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
          {[0, 1, 2].map((i) => <Skeleton key={i} h={200} radius="md" />)}
        </SimpleGrid>
      ) : !scenarios.length && !error ? (
        <Paper withBorder p="xl" radius="md">
          <Center>
            <Stack align="center" gap="sm" maw={420} ta="center">
              <ThemeIcon size={64} radius="xl" variant="light"><IconCalendarPlus size={34} /></ThemeIcon>
              <Title order={3}>Create your first timetable</Title>
              <Text c="dimmed" size="sm">
                Start from the demo to see how it works, or create an empty scenario and add your
                teachers, rooms, class groups and courses.
              </Text>
              <Group mt="sm">
                <Button variant="light" leftSection={<IconFlask size={16} />} onClick={() => create(DEMO_SCENARIO, 'demo')} loading={busy === 'demo'}>
                  Load demo
                </Button>
                <Button leftSection={<IconPlus size={16} />} onClick={createModal.open}>New scenario</Button>
              </Group>
            </Stack>
          </Center>
        </Paper>
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
          {filtered.map((s) => (
            <ScenarioCard key={s.id} s={s}
                          onOpen={() => navigate(`/scenarios/${s.id}`)}
                          onDuplicate={() => duplicate(s)}
                          onExport={() => exportScenario(s)}
                          onDelete={() => remove(s)} />
          ))}
          {!filtered.length && <Text c="dimmed">No scenarios match “{query}”.</Text>}
        </SimpleGrid>
      )}

      <Modal opened={createOpen} onClose={createModal.close} title="New scenario">
        <form onSubmit={(e) => { e.preventDefault(); createModal.close(); create({ ...blankScenario(), ...form }, 'new') }}>
          <Stack>
            <TextInput label="Name" placeholder="e.g. Spring term 2027" required data-autofocus
                       value={form.name} onChange={(e) => setForm({ ...form, name: e.currentTarget.value })} />
            <Textarea label="Description" placeholder="Optional notes" autosize minRows={2}
                      value={form.description} onChange={(e) => setForm({ ...form, description: e.currentTarget.value })} />
            <Group justify="flex-end">
              <Button variant="default" onClick={createModal.close}>Cancel</Button>
              <Button type="submit" disabled={!form.name.trim()} loading={busy === 'new'}>Create</Button>
            </Group>
          </Stack>
        </form>
      </Modal>
    </Container>
  )
}
