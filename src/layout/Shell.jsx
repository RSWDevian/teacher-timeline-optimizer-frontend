import { useEffect, useState } from 'react'
import { Link, NavLink as RouterNavLink, useLocation } from 'react-router-dom'
import {
  ActionIcon, AppShell, Badge, Burger, Divider, Group, NavLink, ScrollArea, Skeleton, Stack, Text,
  ThemeIcon, Tooltip, useComputedColorScheme, useMantineColorScheme,
} from '@mantine/core'
import { useDisclosure, useInterval } from '@mantine/hooks'
import {
  IconCalendarStats, IconDeviceDesktop, IconFolder, IconLayoutDashboard, IconMoon, IconSun,
} from '@tabler/icons-react'

import { api } from '../api/client'
import { ScenarioListProvider, useScenarioList } from '../hooks/ScenarioListContext.jsx'

function ApiStatus() {
  const [ok, setOk] = useState(null)
  const check = () => api.health().then(() => setOk(true)).catch(() => setOk(false))
  const interval = useInterval(check, 15000)
  useEffect(() => {
    check()
    interval.start()
    return interval.stop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const color = ok == null ? 'gray' : ok ? 'teal' : 'red'
  const label = ok == null ? 'Checking API…' : ok ? 'API connected' : 'API offline — start the backend on :8000'
  return (
    <Tooltip label={label}>
      <Badge variant="dot" color={color} size="lg" visibleFrom="xs" style={{ cursor: 'default' }}>
        {ok == null ? 'API' : ok ? 'Online' : 'Offline'}
      </Badge>
    </Tooltip>
  )
}

function ThemeToggle() {
  const { colorScheme, setColorScheme } = useMantineColorScheme()
  const computed = useComputedColorScheme('light')
  const next = colorScheme === 'auto' ? 'light' : colorScheme === 'light' ? 'dark' : 'auto'
  const Icon = colorScheme === 'auto' ? IconDeviceDesktop : computed === 'dark' ? IconMoon : IconSun
  return (
    <Tooltip label={`Theme: ${colorScheme} (click for ${next})`}>
      <ActionIcon variant="default" size="lg" onClick={() => setColorScheme(next)} aria-label="Toggle colour scheme">
        <Icon size={18} stroke={1.6} />
      </ActionIcon>
    </Tooltip>
  )
}

function Navbar({ onNavigate }) {
  const { scenarios, loading } = useScenarioList()
  const location = useLocation()
  return (
    <>
      <AppShell.Section>
        <NavLink component={RouterNavLink} to="/" end label="All scenarios" onClick={onNavigate}
                 leftSection={<IconLayoutDashboard size={18} stroke={1.6} />}
                 active={location.pathname === '/'} />
      </AppShell.Section>
      <Divider my="sm" label="Scenarios" labelPosition="left" />
      <AppShell.Section grow component={ScrollArea} type="scroll">
        {loading && <Stack gap={6}>{[0, 1, 2].map((i) => <Skeleton key={i} h={32} />)}</Stack>}
        {!loading && !scenarios.length && (
          <Text size="sm" c="dimmed" px="sm">No scenarios yet.</Text>
        )}
        {scenarios.map((s) => (
          <NavLink key={s.id} component={RouterNavLink} to={`/scenarios/${s.id}`} onClick={onNavigate}
                   label={s.name}
                   description={`${s.counts.courses} courses · ${s.counts.teachers} teachers`}
                   leftSection={<IconFolder size={16} stroke={1.6} />}
                   active={location.pathname.startsWith(`/scenarios/${s.id}`)} />
        ))}
      </AppShell.Section>
    </>
  )
}

export default function Shell({ children }) {
  const [opened, { toggle, close }] = useDisclosure()
  return (
    <ScenarioListProvider>
      <AppShell
        header={{ height: 60 }}
        navbar={{ width: 270, breakpoint: 'sm', collapsed: { mobile: !opened } }}
        padding="md"
      >
        <AppShell.Header>
          <Group h="100%" px="md" justify="space-between" wrap="nowrap">
            <Group gap="sm" wrap="nowrap">
              <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" aria-label="Toggle navigation" />
              <Group component={Link} to="/" gap={10} wrap="nowrap" style={{ textDecoration: 'none', color: 'inherit' }}>
                <ThemeIcon size={34} radius="md" variant="gradient" gradient={{ from: 'indigo', to: 'violet', deg: 135 }}>
                  <IconCalendarStats size={20} />
                </ThemeIcon>
                <div>
                  <Text fw={700} size="md" lh={1.1}>Timetable Optimizer</Text>
                  <Text size="xs" c="dimmed" lh={1.1} visibleFrom="xs">Constraint-based school scheduling</Text>
                </div>
              </Group>
            </Group>
            <Group gap="xs" wrap="nowrap">
              <ApiStatus />
              <ThemeToggle />
            </Group>
          </Group>
        </AppShell.Header>

        <AppShell.Navbar p="sm">
          <Navbar onNavigate={close} />
        </AppShell.Navbar>

        <AppShell.Main className="app-main">{children}</AppShell.Main>
      </AppShell>
    </ScenarioListProvider>
  )
}
