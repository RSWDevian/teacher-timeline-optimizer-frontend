import { createTheme } from '@mantine/core'

export const theme = createTheme({
  primaryColor: 'indigo',
  primaryShade: { light: 6, dark: 5 },
  fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  headings: { fontFamily: 'Inter, system-ui, sans-serif', fontWeight: '650' },
  defaultRadius: 'md',
  cursorType: 'pointer',
  components: {
    Card: { defaultProps: { withBorder: true, radius: 'md', padding: 'lg' } },
    Paper: { defaultProps: { radius: 'md' } },
    Button: { defaultProps: { radius: 'md' } },
    Tooltip: { defaultProps: { withArrow: true, openDelay: 250 } },
    Modal: { defaultProps: { centered: true, overlayProps: { backgroundOpacity: 0.45, blur: 2 } } },
    Drawer: { defaultProps: { overlayProps: { backgroundOpacity: 0.35, blur: 1 } } },
  },
})

// Fixed course colour palette (Mantine colour names), assigned by a stable hash.
export const COURSE_COLORS = ['indigo', 'teal', 'orange', 'grape', 'cyan', 'pink', 'lime', 'violet', 'yellow', 'red', 'green', 'blue']

/** Distinct colours for a scenario's courses, by list position (hash fallback for unknown ids). */
export function courseColors(courses) {
  const byId = new Map(courses.map((c, i) => [c.id, COURSE_COLORS[i % COURSE_COLORS.length]]))
  return (id) => byId.get(id) || colorFor(id)
}

export function colorFor(key) {
  let h = 0
  for (const ch of String(key)) h = (h * 31 + ch.charCodeAt(0)) % 9973
  return COURSE_COLORS[h % COURSE_COLORS.length]
}
