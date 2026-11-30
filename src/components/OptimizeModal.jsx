import { useEffect, useState } from 'react'
import { Button, Group, Loader, Modal, Progress, Stack, Text } from '@mantine/core'

export default function OptimizeModal({ optimizing, timeLimit, onCancel }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!optimizing) return undefined
    const t = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(t)
  }, [optimizing])

  const elapsed = optimizing ? Math.max(0, (now - optimizing.startedAt) / 1000) : 0
  const pct = Math.min(100, (elapsed / Math.max(timeLimit || 30, 1)) * 100)

  return (
    <Modal opened={!!optimizing} onClose={() => {}} withCloseButton={false} closeOnClickOutside={false}
           closeOnEscape={false} title="Optimizing timetable" size="md">
      <Stack>
        <Group gap="sm" wrap="nowrap">
          <Loader size="sm" />
          <Text size="sm">
            The constraint solver is searching for the best timetable. It stops as soon as it proves
            the best result, or at the {timeLimit}s time limit.
          </Text>
        </Group>
        <Progress value={pct} animated striped size="lg" radius="xl" />
        <Group justify="space-between">
          <Text size="sm" c="dimmed">{elapsed.toFixed(1)}s elapsed</Text>
          <Button variant="subtle" color="gray" size="xs" onClick={onCancel}>Stop waiting</Button>
        </Group>
      </Stack>
    </Modal>
  )
}
