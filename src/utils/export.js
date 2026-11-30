export function download(filename, content, type = 'application/json') {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const csvCell = (v) => {
  const s = v == null ? '' : String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function scheduleToCsv(entries) {
  const header = ['day', 'period', 'course', 'teacher', 'room', 'class_group']
  const rows = entries.map((e) => header.map((k) => csvCell(e[k])).join(','))
  return [header.join(','), ...rows].join('\n')
}

export const slug = (s) => String(s || 'scenario').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'scenario'

/** Period labels from the API look like "Period 3"; return 3. */
export const periodNumber = (p) => (typeof p === 'number' ? p : Number(String(p).replace(/\D/g, '')))
