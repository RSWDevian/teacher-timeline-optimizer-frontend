import { useMemo, useState } from 'react'
import { Badge, Drawer, Group, Progress, Text, Tooltip } from '@mantine/core'
import { modals } from '@mantine/modals'
import { IconBook, IconDoor, IconUsers, IconUsersGroup } from '@tabler/icons-react'

import { DAYS, ENTITY_META, PERIODS } from '../../api/constants'
import { colorFor, courseColors } from '../../theme'
import { nextId } from '../../utils/validate'
import { blockedSlots } from '../../utils/availability'
import EntityTable from './EntityTable.jsx'
import { CourseForm, GroupForm, RoomForm, TeacherForm } from './EntityForms.jsx'

const SLOT_COUNT = DAYS.length * PERIODS.length

function blank(key, items) {
  const id = nextId(items, ENTITY_META[key].prefix)
  switch (key) {
    case 'teachers': return { id, name: '', subject: [], available_days: [...DAYS], max_hours_per_week: 12, unavailable_slots: [] }
    case 'rooms': return { id, capacity: 30, is_lab: false }
    case 'class_groups': return { id, name: '', size: 25 }
    default: return { id, subject: '', required_hours: 3, requires_lab: false, allowed_teachers: [], class_group_id: null, max_per_day: 1 }
  }
}

function useColumns(key, draft) {
  return useMemo(() => {
    const teacherName = Object.fromEntries(draft.teachers.map((t) => [t.id, t.name]))
    const groupName = Object.fromEntries(draft.class_groups.map((g) => [g.id, g.name]))
    const hoursByTeacherCourses = (tid) => draft.courses.filter((c) => c.allowed_teachers.includes(tid)).length
    const courseColor = courseColors(draft.courses)
    const idCol = { key: 'id', label: 'ID', render: (x) => <Text size="sm" ff="monospace">{x.id}</Text>, width: 110 }

    if (key === 'teachers') {
      return [
        { key: 'name', label: 'Name', render: (t) => <Text size="sm" fw={500}>{t.name}</Text> },
        idCol,
        { key: 'subject', label: 'Subjects', sortValue: (t) => (t.subject || []).join(','),
          render: (t) => <Group gap={4}>{(t.subject || []).map((s) => <Badge key={s} size="sm" variant="light" color={colorFor(s)}>{s}</Badge>)}</Group> },
        { key: 'max_hours_per_week', label: 'Max h/week', width: 110 },
        { key: 'availability', label: 'Availability', sortValue: (t) => SLOT_COUNT - blockedSlots(t).size,
          render: (t) => {
            const free = SLOT_COUNT - blockedSlots(t).size
            return (
              <Tooltip label={`${free} of ${SLOT_COUNT} periods free · days: ${(t.available_days?.length ? t.available_days : DAYS).join(', ')}`}>
                <div style={{ minWidth: 110 }}>
                  <Text size="xs" c="dimmed">{free}/{SLOT_COUNT} periods</Text>
                  <Progress value={(free / SLOT_COUNT) * 100} size="sm" color={free < 8 ? 'orange' : 'teal'} />
                </div>
              </Tooltip>
            )
          } },
        { key: 'courses', label: 'Courses', sortValue: (t) => hoursByTeacherCourses(t.id), render: (t) => hoursByTeacherCourses(t.id), width: 90 },
      ]
    }
    if (key === 'rooms') {
      return [
        idCol,
        { key: 'capacity', label: 'Capacity', render: (r) => `${r.capacity} seats` },
        { key: 'is_lab', label: 'Type', sortValue: (r) => (r.is_lab ? 1 : 0),
          render: (r) => (r.is_lab ? <Badge color="grape" variant="light">Laboratory</Badge> : <Badge color="gray" variant="light">Classroom</Badge>) },
      ]
    }
    if (key === 'class_groups') {
      return [
        { key: 'name', label: 'Name', render: (g) => <Text size="sm" fw={500}>{g.name}</Text> },
        idCol,
        { key: 'size', label: 'Students' },
        { key: 'hours', label: 'Weekly hours', sortValue: (g) => draft.courses.filter((c) => c.class_group_id === g.id).reduce((n, c) => n + c.required_hours, 0),
          render: (g) => {
            const h = draft.courses.filter((c) => c.class_group_id === g.id).reduce((n, c) => n + c.required_hours, 0)
            return (
              <div style={{ minWidth: 110 }}>
                <Text size="xs" c={h > SLOT_COUNT ? 'red' : 'dimmed'}>{h}/{SLOT_COUNT} periods</Text>
                <Progress value={Math.min(100, (h / SLOT_COUNT) * 100)} size="sm" color={h > SLOT_COUNT ? 'red' : 'indigo'} />
              </div>
            )
          } },
      ]
    }
    return [
      { key: 'subject', label: 'Subject', render: (c) => <Badge variant="light" color={courseColor(c.id)}>{c.subject}</Badge> },
      idCol,
      { key: 'class_group_id', label: 'Class group', sortValue: (c) => groupName[c.class_group_id] || '',
        render: (c) => (c.class_group_id ? groupName[c.class_group_id] || <Text c="red" size="sm">{c.class_group_id}?</Text> : <Text c="dimmed" size="sm">—</Text>) },
      { key: 'required_hours', label: 'Hours', width: 80 },
      { key: 'allowed_teachers', label: 'Teachers', sortValue: (c) => c.allowed_teachers.join(','),
        render: (c) => (c.allowed_teachers.length
          ? <Text size="sm" lineClamp={2}>{c.allowed_teachers.map((t) => teacherName[t] || t).join(', ')}</Text>
          : <Text c="red" size="sm">None</Text>) },
      { key: 'flags', label: 'Rules', sortable: false,
        render: (c) => (
          <Group gap={4}>
            {c.requires_lab && <Badge size="sm" color="grape" variant="light">Lab</Badge>}
            {c.max_per_day != null && <Badge size="sm" color="gray" variant="light">≤{c.max_per_day}/day</Badge>}
          </Group>
        ) },
    ]
  }, [key, draft])
}

const SEARCH = {
  teachers: (t) => `${t.id} ${t.name} ${(t.subject || []).join(' ')}`,
  rooms: (r) => `${r.id} ${r.is_lab ? 'lab laboratory' : 'classroom'}`,
  class_groups: (g) => `${g.id} ${g.name}`,
  courses: (c) => `${c.id} ${c.subject} ${c.class_group_id || ''} ${c.allowed_teachers.join(' ')}`,
}
const FORMS = { teachers: TeacherForm, rooms: RoomForm, class_groups: GroupForm, courses: CourseForm }
const ICONS = { teachers: IconUsers, rooms: IconDoor, class_groups: IconUsersGroup, courses: IconBook }
const EMPTY_TEXT = {
  teachers: 'Teachers have subjects they can teach, a weekly hour limit and the periods they are available.',
  rooms: 'Rooms have a seating capacity. Mark laboratories so lab courses go there.',
  class_groups: 'A class group is a set of students who attend classes together, so their courses never overlap.',
  courses: 'A course is a subject taught to a class group for a number of hours each week by one of its allowed teachers.',
}

export default function EntityManager({ entityKey, draft, upsertEntity, removeEntity }) {
  const meta = ENTITY_META[entityKey]
  const items = draft[entityKey]
  const columns = useColumns(entityKey, draft)
  const [editing, setEditing] = useState(null) // { item, originalId | null }
  const Form = FORMS[entityKey]

  const takenIds = useMemo(
    () => new Set(items.map((x) => x.id).filter((id) => id !== editing?.originalId)),
    [items, editing],
  )

  const confirmDelete = (item) => {
    const refs = entityKey === 'teachers'
      ? draft.courses.filter((c) => c.allowed_teachers.includes(item.id)).length
      : entityKey === 'class_groups' ? draft.courses.filter((c) => c.class_group_id === item.id).length : 0
    modals.openConfirmModal({
      title: `Delete ${meta.singular.toLowerCase()} ${item.name || item.id}?`,
      children: (
        <Text size="sm">
          {refs ? `${refs} course${refs > 1 ? 's' : ''} reference${refs > 1 ? '' : 's'} it; ${entityKey === 'teachers' ? 'it will be removed from their allowed teachers' : 'they will no longer have a class group'}. ` : ''}
          The change is applied to the draft. Save the scenario to keep it.
        </Text>
      ),
      labels: { confirm: 'Delete', cancel: 'Cancel' },
      confirmProps: { color: 'red' },
      onConfirm: () => removeEntity(entityKey, item.id),
    })
  }

  const duplicate = (item) => {
    const copy = { ...structuredClone(item), id: nextId(items, `${item.id}-`) }
    if ('name' in copy) copy.name = `${item.name} (copy)`
    setEditing({ item: copy, originalId: null })
  }

  return (
    <>
      <EntityTable
        singular={meta.singular}
        items={items}
        columns={columns}
        searchText={SEARCH[entityKey]}
        emptyIcon={ICONS[entityKey]}
        emptyText={EMPTY_TEXT[entityKey]}
        onAdd={() => setEditing({ item: blank(entityKey, items), originalId: null })}
        onEdit={(item) => setEditing({ item: structuredClone(item), originalId: item.id })}
        onDuplicate={duplicate}
        onDelete={confirmDelete}
      />
      <Drawer opened={!!editing} onClose={() => setEditing(null)} position="right" size="lg"
              title={<Text fw={600}>{editing?.originalId ? `Edit ${meta.singular.toLowerCase()}` : `New ${meta.singular.toLowerCase()}`}</Text>}>
        {editing && (
          <Form
            key={editing.originalId ?? editing.item.id}
            initial={editing.item}
            isNew={!editing.originalId}
            takenIds={takenIds}
            draft={draft}
            onCancel={() => setEditing(null)}
            onSubmit={(item) => { upsertEntity(entityKey, item, editing.originalId); setEditing(null) }}
          />
        )}
      </Drawer>
    </>
  )
}
