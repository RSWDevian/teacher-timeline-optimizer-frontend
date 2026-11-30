export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
export const DAY_LABELS = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday' }
export const PERIODS = [1, 2, 3, 4]
export const SLOTS_PER_WEEK = DAYS.length * PERIODS.length

export const DEFAULT_PREFERENCES = {
  balance_weight: 1,
  gap_weight: 10,
  spread_weight: 3,
  continuity_weight: 5,
  time_limit_seconds: 30,
}

export const PREFERENCE_FIELDS = [
  {
    key: 'gap_weight',
    label: 'Avoid idle gaps',
    description: 'Penalty for each free period sandwiched between two classes in a class group\'s day.',
    min: 0, max: 20, step: 0.5,
  },
  {
    key: 'spread_weight',
    label: 'Spread sessions across the week',
    description: 'Penalty for each extra session of the same course on one day.',
    min: 0, max: 20, step: 0.5,
  },
  {
    key: 'balance_weight',
    label: 'Balance teacher workload',
    description: 'Penalty on the busiest teacher\'s weekly hours, so work is shared more evenly.',
    min: 0, max: 20, step: 0.5,
  },
  {
    key: 'continuity_weight',
    label: 'One teacher per course',
    description: 'Penalty for each teacher used by a course; keeps a course with the same teacher.',
    min: 0, max: 20, step: 0.5,
  },
]

export const PREFERENCE_PRESETS = {
  Balanced: { ...DEFAULT_PREFERENCES },
  'Compact days': { balance_weight: 1, gap_weight: 20, spread_weight: 1, continuity_weight: 5 },
  'Spread out': { balance_weight: 1, gap_weight: 4, spread_weight: 15, continuity_weight: 5 },
  'Fair workload': { balance_weight: 10, gap_weight: 5, spread_weight: 3, continuity_weight: 2 },
}

export const blankScenario = () => ({
  name: 'New scenario',
  description: '',
  teachers: [],
  rooms: [],
  class_groups: [],
  courses: [],
  preferences: { ...DEFAULT_PREFERENCES },
})

export const DEMO_SCENARIO = {
  name: 'Demo — Middle school',
  description: 'Two class groups, five teachers, a science lab. Ready to optimize.',
  teachers: [
    { id: 't1', name: 'Anita Smith', subject: ['Math'], available_days: ['Mon', 'Tue', 'Wed', 'Thu'],
      max_hours_per_week: 12, unavailable_slots: ['Mon-1'] },
    { id: 't2', name: 'Rahul Rao', subject: ['Physics', 'Math'], available_days: [...DAYS],
      max_hours_per_week: 12, unavailable_slots: [] },
    { id: 't3', name: 'Grace Lee', subject: ['English'], available_days: ['Tue', 'Wed', 'Thu', 'Fri'],
      max_hours_per_week: 10, unavailable_slots: ['Fri-4'] },
    { id: 't4', name: 'Omar Haddad', subject: ['Chemistry', 'Biology'], available_days: [...DAYS],
      max_hours_per_week: 10, unavailable_slots: [] },
    { id: 't5', name: 'Meera Iyer', subject: ['History'], available_days: ['Mon', 'Wed', 'Fri'],
      max_hours_per_week: 6, unavailable_slots: [] },
  ],
  rooms: [
    { id: 'r101', capacity: 32, is_lab: false },
    { id: 'r102', capacity: 28, is_lab: false },
    { id: 'lab1', capacity: 30, is_lab: true },
  ],
  class_groups: [
    { id: 'g8a', name: 'Grade 8-A', size: 27 },
    { id: 'g8b', name: 'Grade 8-B', size: 25 },
  ],
  courses: [
    { id: 'math8a', subject: 'Math', required_hours: 4, requires_lab: false, allowed_teachers: ['t1', 't2'], class_group_id: 'g8a', max_per_day: 1 },
    { id: 'math8b', subject: 'Math', required_hours: 4, requires_lab: false, allowed_teachers: ['t1', 't2'], class_group_id: 'g8b', max_per_day: 1 },
    { id: 'phys8a', subject: 'Physics', required_hours: 2, requires_lab: true, allowed_teachers: ['t2'], class_group_id: 'g8a', max_per_day: 1 },
    { id: 'chem8b', subject: 'Chemistry', required_hours: 2, requires_lab: true, allowed_teachers: ['t4'], class_group_id: 'g8b', max_per_day: 1 },
    { id: 'eng8a', subject: 'English', required_hours: 3, requires_lab: false, allowed_teachers: ['t3'], class_group_id: 'g8a', max_per_day: 1 },
    { id: 'eng8b', subject: 'English', required_hours: 3, requires_lab: false, allowed_teachers: ['t3'], class_group_id: 'g8b', max_per_day: 1 },
    { id: 'bio8a', subject: 'Biology', required_hours: 2, requires_lab: true, allowed_teachers: ['t4'], class_group_id: 'g8a', max_per_day: null },
    { id: 'hist8b', subject: 'History', required_hours: 2, requires_lab: false, allowed_teachers: ['t5'], class_group_id: 'g8b', max_per_day: 1 },
  ],
  preferences: { ...DEFAULT_PREFERENCES },
}

export const ENTITY_META = {
  teachers: { label: 'Teachers', singular: 'Teacher', prefix: 't' },
  rooms: { label: 'Rooms', singular: 'Room', prefix: 'r' },
  class_groups: { label: 'Class groups', singular: 'Class group', prefix: 'g' },
  courses: { label: 'Courses', singular: 'Course', prefix: 'c' },
}
