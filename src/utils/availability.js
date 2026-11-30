import { DAYS, PERIODS } from '../api/constants'

/** Which slots are blocked, as a Set of "Mon-1" keys. */
export function blockedSlots({ available_days: days = [], unavailable_slots: slots = [] }) {
  const blocked = new Set()
  for (const d of DAYS) {
    for (const p of PERIODS) {
      const k = `${d}-${p}`
      if ((days.length && !days.includes(d)) || slots.includes(k)) blocked.add(k)
    }
  }
  return blocked
}

/**
 * Convert a blocked-slot set back to the API shape. A day with every period blocked
 * is dropped from available_days. If every slot is blocked we must not send an empty
 * available_days (the solver reads that as "available every day"), so all days are
 * kept and every slot is listed as unavailable.
 */
export function toAvailability(blocked) {
  const available = DAYS.filter((d) => PERIODS.some((p) => !blocked.has(`${d}-${p}`)))
  if (!available.length) {
    return { available_days: [...DAYS], unavailable_slots: DAYS.flatMap((d) => PERIODS.map((p) => `${d}-${p}`)) }
  }
  const unavailable = available.flatMap((d) => PERIODS.filter((p) => blocked.has(`${d}-${p}`)).map((p) => `${d}-${p}`))
  return { available_days: available, unavailable_slots: unavailable }
}
