import { useMemo, useState } from 'react'
import {
  ActionIcon, Button, Center, Group, Paper, ScrollArea, Stack, Table, Text, TextInput, ThemeIcon, Tooltip, UnstyledButton,
} from '@mantine/core'
import {
  IconChevronDown, IconChevronUp, IconCopy, IconPencil, IconPlus, IconSearch, IconSelector, IconTrash,
} from '@tabler/icons-react'

function SortHeader({ label, sorted, reversed, onSort, sortable }) {
  if (!sortable) return <Table.Th>{label}</Table.Th>
  const Icon = sorted ? (reversed ? IconChevronUp : IconChevronDown) : IconSelector
  return (
    <Table.Th>
      <UnstyledButton onClick={onSort} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <Text fw={600} size="sm">{label}</Text>
        <Icon size={14} stroke={1.6} />
      </UnstyledButton>
    </Table.Th>
  )
}

/**
 * columns: [{ key, label, render?(item), sortValue?(item), width? }]
 */
export default function EntityTable({
  singular, items, columns, searchText, onAdd, onEdit, onDuplicate, onDelete, emptyIcon: EmptyIcon, emptyText,
}) {
  const [query, setQuery] = useState('')
  const [sortKey, setSortKey] = useState(null)
  const [reversed, setReversed] = useState(false)

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = q ? items.filter((it) => searchText(it).toLowerCase().includes(q)) : items
    const col = columns.find((c) => c.key === sortKey)
    if (col) {
      const val = col.sortValue || ((it) => it[col.key])
      list = [...list].sort((a, b) => {
        const x = val(a)
        const y = val(b)
        const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), undefined, { numeric: true })
        return reversed ? -r : r
      })
    }
    return list
  }, [items, query, sortKey, reversed, columns, searchText])

  const sortBy = (key) => {
    setReversed(key === sortKey ? !reversed : false)
    setSortKey(key)
  }

  if (!items.length) {
    return (
      <Paper withBorder p="xl">
        <Center>
          <Stack align="center" gap="xs" ta="center" maw={380}>
            {EmptyIcon && <ThemeIcon size={52} radius="xl" variant="light"><EmptyIcon size={28} /></ThemeIcon>}
            <Text fw={600}>No {singular.toLowerCase()}s yet</Text>
            <Text size="sm" c="dimmed">{emptyText}</Text>
            <Button mt="xs" leftSection={<IconPlus size={16} />} onClick={onAdd}>Add {singular.toLowerCase()}</Button>
          </Stack>
        </Center>
      </Paper>
    )
  }

  return (
    <Paper withBorder>
      <Group justify="space-between" p="sm" gap="sm">
        <TextInput placeholder={`Search ${singular.toLowerCase()}s…`} leftSection={<IconSearch size={15} />}
                   value={query} onChange={(e) => setQuery(e.currentTarget.value)} w={{ base: '100%', xs: 280 }} size="sm" />
        <Group gap="sm">
          <Text size="sm" c="dimmed">{rows.length === items.length ? `${items.length} total` : `${rows.length} of ${items.length}`}</Text>
          <Button size="sm" leftSection={<IconPlus size={16} />} onClick={onAdd}>Add {singular.toLowerCase()}</Button>
        </Group>
      </Group>
      <ScrollArea type="auto">
        <Table highlightOnHover verticalSpacing="sm" miw={640} stickyHeader>
          <Table.Thead>
            <Table.Tr>
              {columns.map((c) => (
                <SortHeader key={c.key} label={c.label} sortable={c.sortable !== false}
                            sorted={sortKey === c.key} reversed={reversed} onSort={() => sortBy(c.key)} />
              ))}
              <Table.Th w={116} />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((it) => (
              <Table.Tr key={it.id} onDoubleClick={() => onEdit(it)} style={{ cursor: 'default' }}>
                {columns.map((c) => (
                  <Table.Td key={c.key} w={c.width}>{c.render ? c.render(it) : it[c.key]}</Table.Td>
                ))}
                <Table.Td>
                  <Group gap={2} justify="flex-end" wrap="nowrap">
                    <Tooltip label="Edit"><ActionIcon variant="subtle" onClick={() => onEdit(it)} aria-label={`Edit ${it.id}`}><IconPencil size={16} /></ActionIcon></Tooltip>
                    <Tooltip label="Duplicate"><ActionIcon variant="subtle" color="gray" onClick={() => onDuplicate(it)} aria-label={`Duplicate ${it.id}`}><IconCopy size={16} /></ActionIcon></Tooltip>
                    <Tooltip label="Delete"><ActionIcon variant="subtle" color="red" onClick={() => onDelete(it)} aria-label={`Delete ${it.id}`}><IconTrash size={16} /></ActionIcon></Tooltip>
                  </Group>
                </Table.Td>
              </Table.Tr>
            ))}
            {!rows.length && (
              <Table.Tr><Table.Td colSpan={columns.length + 1}><Text c="dimmed" ta="center" py="md">No matches for “{query}”.</Text></Table.Td></Table.Tr>
            )}
          </Table.Tbody>
        </Table>
      </ScrollArea>
    </Paper>
  )
}
