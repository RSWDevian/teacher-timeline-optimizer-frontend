import { Button, Card, Group, NumberInput, SimpleGrid, Slider, Stack, Text, Title } from '@mantine/core'
import { IconClock, IconRestore } from '@tabler/icons-react'

import { DEFAULT_PREFERENCES, PREFERENCE_FIELDS, PREFERENCE_PRESETS } from '../api/constants'

function matchesPreset(prefs, preset) {
  return PREFERENCE_FIELDS.every((f) => Number(prefs[f.key]) === Number(preset[f.key]))
}

export default function PreferencesForm({ preferences, onChange }) {
  const set = (key, value) => onChange({ ...preferences, [key]: value === '' ? 0 : Number(value) })
  const total = PREFERENCE_FIELDS.reduce((n, f) => n + Number(preferences[f.key] || 0), 0) || 1

  return (
    <Stack>
      <Card>
        <Group justify="space-between" align="flex-start" mb="sm" wrap="wrap">
          <div>
            <Title order={4}>Optimization goals</Title>
            <Text size="sm" c="dimmed" maw={560}>
              Hard rules (no double-booking, availability, labs, capacity, hour limits) are always
              enforced. These weights decide which good timetable is preferred. Higher means more important.
            </Text>
          </div>
          <Button variant="subtle" size="xs" leftSection={<IconRestore size={14} />}
                  onClick={() => onChange({ ...DEFAULT_PREFERENCES, time_limit_seconds: preferences.time_limit_seconds })}>
            Reset
          </Button>
        </Group>
        <Group gap="xs" mb="lg">
          <Text size="sm" fw={500}>Presets:</Text>
          {Object.entries(PREFERENCE_PRESETS).map(([name, preset]) => (
            <Button key={name} size="compact-sm" radius="xl"
                    variant={matchesPreset(preferences, preset) ? 'filled' : 'default'}
                    onClick={() => onChange({ ...preferences, ...preset, time_limit_seconds: preferences.time_limit_seconds })}>
              {name}
            </Button>
          ))}
        </Group>
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="xl" verticalSpacing="xl">
          {PREFERENCE_FIELDS.map((f) => (
            <div key={f.key}>
              <Group justify="space-between" mb={2} wrap="nowrap">
                <Text size="sm" fw={600}>{f.label}</Text>
                <Group gap={6} wrap="nowrap">
                  <Text size="xs" c="dimmed">{Math.round((Number(preferences[f.key] || 0) / total) * 100)}%</Text>
                  <NumberInput size="xs" w={76} min={f.min} max={f.max} step={f.step} decimalScale={1}
                               value={preferences[f.key] ?? 0} onChange={(v) => set(f.key, v)} aria-label={f.label} />
                </Group>
              </Group>
              <Text size="xs" c="dimmed" mb="xs">{f.description}</Text>
              <Slider min={f.min} max={f.max} step={f.step} value={Number(preferences[f.key] ?? 0)}
                      onChange={(v) => set(f.key, v)} label={(v) => v.toFixed(1)}
                      marks={[{ value: 0, label: 'Off' }, { value: 10, label: '10' }, { value: 20, label: '20' }]} mb="md" />
            </div>
          ))}
        </SimpleGrid>
      </Card>
      <Card>
        <Group justify="space-between" wrap="wrap" align="flex-end">
          <div>
            <Group gap={6}><IconClock size={18} /><Title order={5}>Solver time limit</Title></Group>
            <Text size="sm" c="dimmed" maw={520}>
              The best schedule found within this time is returned. Small scenarios finish in well
              under a second; large ones benefit from more time.
            </Text>
          </div>
          <NumberInput w={160} min={1} max={300} suffix=" s" allowDecimal={false}
                       value={preferences.time_limit_seconds} onChange={(v) => set('time_limit_seconds', v || 1)} />
        </Group>
      </Card>
    </Stack>
  )
}
