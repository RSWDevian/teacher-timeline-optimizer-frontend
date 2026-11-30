import { useMemo } from 'react'
import {
  Alert, Autocomplete, Button, Group, MultiSelect, NumberInput, SegmentedControl, Select, Stack, Switch,
  TagsInput, Text, TextInput,
} from '@mantine/core'
import { useForm } from '@mantine/form'
import { IconAlertTriangle, IconInfoCircle } from '@tabler/icons-react'

import { blockedSlots } from '../../utils/availability'
import AvailabilityPicker from '../AvailabilityPicker.jsx'

const ID_RE = /^[A-Za-z0-9_.-]+$/

function idValidator(takenIds) {
  return (v) => {
    const s = String(v || '').trim()
    if (!s) return 'ID is required'
    if (!ID_RE.test(s)) return 'Use letters, numbers, - _ or . (no spaces)'
    if (takenIds.has(s)) return 'This ID is already used'
    return null
  }
}

const positive = (label, min = 1) => (v) => (v === '' || v == null || v < min ? `${label} must be at least ${min}` : null)

function Actions({ onCancel, isNew, singular }) {
  return (
    <Group justify="flex-end" mt="md">
      <Button variant="default" onClick={onCancel}>Cancel</Button>
      <Button type="submit">{isNew ? `Add ${singular.toLowerCase()}` : 'Save changes'}</Button>
    </Group>
  )
}

function IdField({ form, description }) {
  return (
    <TextInput label="ID" description={description} withAsterisk {...form.getInputProps('id')}
               onBlur={(e) => form.setFieldValue('id', e.currentTarget.value.trim())} />
  )
}

export function TeacherForm({ initial, isNew, takenIds, draft, onSubmit, onCancel }) {
  const knownSubjects = useMemo(
    () => [...new Set([...draft.teachers.flatMap((t) => t.subject || []), ...draft.courses.map((c) => c.subject)])].filter(Boolean).sort(),
    [draft],
  )
  const form = useForm({
    mode: 'controlled',
    initialValues: initial,
    validate: {
      id: idValidator(takenIds),
      name: (v) => (v.trim() ? null : 'Name is required'),
      subject: (v) => (v.length ? null : 'Add at least one subject'),
      max_hours_per_week: positive('Weekly hours', 0),
    },
  })
  const free = 20 - blockedSlots(form.values).size
  return (
    <form onSubmit={form.onSubmit((v) => onSubmit({ ...v, id: v.id.trim(), name: v.name.trim() }))}>
      <Stack>
        <Group grow align="flex-start">
          <TextInput label="Full name" placeholder="e.g. Anita Smith" withAsterisk data-autofocus {...form.getInputProps('name')} />
          <IdField form={form} description="Short unique code" />
        </Group>
        <TagsInput label="Subjects" description="Type and press Enter; pick from subjects used elsewhere" withAsterisk
                   data={knownSubjects} clearable {...form.getInputProps('subject')} />
        <NumberInput label="Max teaching hours per week" min={0} max={40} allowDecimal={false}
                     description={free < form.values.max_hours_per_week ? `Only ${free} periods are available below, so the effective limit is ${free}.` : 'Upper limit on scheduled periods'}
                     {...form.getInputProps('max_hours_per_week')} />
        <AvailabilityPicker
          value={form.values}
          description="Green periods can be scheduled. Grey periods are blocked."
          onChange={({ available_days, unavailable_slots }) => form.setValues({ available_days, unavailable_slots })}
        />
        <Actions onCancel={onCancel} isNew={isNew} singular="Teacher" />
      </Stack>
    </form>
  )
}

export function RoomForm({ initial, isNew, takenIds, draft, onSubmit, onCancel }) {
  const form = useForm({
    mode: 'controlled',
    initialValues: initial,
    validate: { id: idValidator(takenIds), capacity: positive('Capacity') },
  })
  const largest = Math.max(0, ...draft.class_groups.map((g) => g.size || 0))
  return (
    <form onSubmit={form.onSubmit((v) => onSubmit({ ...v, id: v.id.trim() }))}>
      <Stack>
        <IdField form={form} description="Room number or code, e.g. r101 or lab1" />
        <NumberInput label="Capacity (seats)" min={1} max={1000} allowDecimal={false} withAsterisk
                     description={largest && form.values.capacity < largest ? `Smaller than your largest class group (${largest}); it can't host that group.` : undefined}
                     {...form.getInputProps('capacity')} />
        <Stack gap={6}>
          <Text size="sm" fw={500}>Room type</Text>
          <SegmentedControl data={[{ value: 'class', label: 'Classroom' }, { value: 'lab', label: 'Laboratory' }]}
                            value={form.values.is_lab ? 'lab' : 'class'}
                            onChange={(v) => form.setFieldValue('is_lab', v === 'lab')} />
          <Text size="xs" c="dimmed">Courses that require a lab can only be scheduled in laboratories. Labs can also host normal classes.</Text>
        </Stack>
        <Actions onCancel={onCancel} isNew={isNew} singular="Room" />
      </Stack>
    </form>
  )
}

export function GroupForm({ initial, isNew, takenIds, draft, onSubmit, onCancel }) {
  const form = useForm({
    mode: 'controlled',
    initialValues: initial,
    validate: {
      id: idValidator(takenIds),
      name: (v) => (v.trim() ? null : 'Name is required'),
      size: positive('Size'),
    },
  })
  const fitting = draft.rooms.filter((r) => r.capacity >= (form.values.size || 0)).length
  return (
    <form onSubmit={form.onSubmit((v) => onSubmit({ ...v, id: v.id.trim(), name: v.name.trim() }))}>
      <Stack>
        <Group grow align="flex-start">
          <TextInput label="Name" placeholder="e.g. Grade 8-A" withAsterisk data-autofocus {...form.getInputProps('name')} />
          <IdField form={form} description="Short unique code" />
        </Group>
        <NumberInput label="Number of students" min={1} max={1000} allowDecimal={false} withAsterisk
                     description={draft.rooms.length ? `${fitting} of ${draft.rooms.length} rooms are big enough` : undefined}
                     error={draft.rooms.length && !fitting ? 'No room is big enough for this group' : undefined}
                     {...form.getInputProps('size')} />
        <Text size="xs" c="dimmed">
          Courses assigned to the same class group are never scheduled at the same time, and they
          only go in rooms with enough seats.
        </Text>
        <Actions onCancel={onCancel} isNew={isNew} singular="Class group" />
      </Stack>
    </form>
  )
}

export function CourseForm({ initial, isNew, takenIds, draft, onSubmit, onCancel }) {
  const form = useForm({
    mode: 'controlled',
    initialValues: { ...initial, limit_per_day: initial.max_per_day != null },
    validate: {
      id: idValidator(takenIds),
      subject: (v) => (v.trim() ? null : 'Subject is required'),
      required_hours: positive('Hours', 1),
      allowed_teachers: (v) => (v.length ? null : 'Pick at least one teacher'),
      max_per_day: (v, values) => (values.limit_per_day && (!v || v < 1) ? 'Must be at least 1' : null),
    },
  })
  const v = form.values
  const subjects = useMemo(
    () => [...new Set(draft.teachers.flatMap((t) => t.subject || []))].filter(Boolean).sort(),
    [draft.teachers],
  )
  const teacherOptions = useMemo(() => {
    const qualified = draft.teachers.filter((t) => (t.subject || []).includes(v.subject))
    const others = draft.teachers.filter((t) => !(t.subject || []).includes(v.subject))
    const opt = (t, extra = '') => ({ value: t.id, label: `${t.name} (${t.id})${extra}` })
    return [
      { group: v.subject ? `Teaches ${v.subject}` : 'Teachers', items: qualified.map((t) => opt(t)) },
      ...(others.length ? [{ group: 'Other teachers (subject not listed)', items: others.map((t) => opt(t, ` — ${(t.subject || []).join(', ')}`)) }] : []),
    ].filter((g) => g.items.length)
  }, [draft.teachers, v.subject])
  const unqualified = v.allowed_teachers.filter((id) => {
    const t = draft.teachers.find((x) => x.id === id)
    return t && !(t.subject || []).includes(v.subject)
  })
  const group = draft.class_groups.find((g) => g.id === v.class_group_id)
  const rooms = draft.rooms.filter((r) => (!v.requires_lab || r.is_lab) && (!group || r.capacity >= group.size))
  const roomNeeds = [v.requires_lab && 'a lab', group && `≥ ${group.size} seats`].filter(Boolean)
  const noTeacherForSubject = v.subject && !draft.teachers.some((t) => (t.subject || []).includes(v.subject))

  const submit = ({ limit_per_day: limit, ...rest }) => onSubmit({
    ...rest,
    id: rest.id.trim(),
    subject: rest.subject.trim(),
    class_group_id: rest.class_group_id || null,
    max_per_day: limit ? rest.max_per_day : null,
  })

  return (
    <form onSubmit={form.onSubmit(submit)}>
      <Stack>
        <Group grow align="flex-start">
          <Autocomplete label="Subject" placeholder="e.g. Math" withAsterisk data={subjects} data-autofocus
                        {...form.getInputProps('subject')} />
          <IdField form={form} description="e.g. math8a" />
        </Group>
        {noTeacherForSubject && (
          <Alert variant="light" color="yellow" icon={<IconAlertTriangle size={16} />} p="xs">
            No teacher lists “{v.subject}” as a subject yet. Add it to a teacher, or the course can't be scheduled.
          </Alert>
        )}
        <Select label="Class group" placeholder="None (no student clash checks)" clearable searchable
                data={draft.class_groups.map((g) => ({ value: g.id, label: `${g.name} · ${g.size} students` }))}
                description="Courses in the same class group never overlap"
                {...form.getInputProps('class_group_id')} />
        <MultiSelect label="Allowed teachers" withAsterisk searchable placeholder="Pick one or more"
                     data={teacherOptions} nothingFoundMessage="No teachers yet — add some first"
                     description="The optimizer chooses among these; it prefers to keep one teacher per course"
                     {...form.getInputProps('allowed_teachers')} />
        {!!unqualified.length && (
          <Text size="xs" c="orange">
            {unqualified.join(', ')} {unqualified.length > 1 ? "don't" : "doesn't"} teach {v.subject || 'this subject'} and will never be assigned.
          </Text>
        )}
        <Group grow align="flex-start">
          <NumberInput label="Hours per week" min={1} max={20} allowDecimal={false} withAsterisk
                       {...form.getInputProps('required_hours')} />
          <Stack gap={8} pt={4}>
            <Switch label="Requires a lab" {...form.getInputProps('requires_lab', { type: 'checkbox' })} />
            <Switch label="Limit sessions per day" {...form.getInputProps('limit_per_day', { type: 'checkbox' })} />
          </Stack>
        </Group>
        {v.limit_per_day && (
          <NumberInput label="Max sessions per day" min={1} max={4} allowDecimal={false} w={200}
                       {...form.getInputProps('max_per_day')} />
        )}
        <Alert variant="light" color={rooms.length ? 'blue' : 'red'} icon={<IconInfoCircle size={16} />} p="xs">
          {rooms.length
            ? `${rooms.length} room${rooms.length > 1 ? 's' : ''} can host this course: ${rooms.map((r) => r.id).join(', ')}`
            : `No room fits this course${roomNeeds.length ? ` (needs ${roomNeeds.join(' with ')})` : ' — add a room first'}.`}
        </Alert>
        <Actions onCancel={onCancel} isNew={isNew} singular="Course" />
      </Stack>
    </form>
  )
}
