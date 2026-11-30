import { Link } from 'react-router-dom'
import { Button, Center, Stack, Text, Title } from '@mantine/core'

export default function NotFound({ message = 'This page does not exist.' }) {
  return (
    <Center mih="60vh">
      <Stack align="center" gap="xs">
        <Title order={1} c="dimmed">404</Title>
        <Text>{message}</Text>
        <Button component={Link} to="/" variant="light" mt="sm">Back to scenarios</Button>
      </Stack>
    </Center>
  )
}
