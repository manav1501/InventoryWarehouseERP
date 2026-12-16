import { format, formatDistanceToNow, parseISO } from 'date-fns'

export function formatDate(iso: string | null | undefined) {
  if (!iso) return '—'
  const d = parseISO(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return format(d, 'dd MMM yyyy')
}

export function formatDateTime(iso: string | null | undefined) {
  if (!iso) return '—'
  const d = parseISO(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return format(d, 'dd MMM yyyy, HH:mm')
}

export function fromNow(iso: string) {
  try {
    return formatDistanceToNow(parseISO(iso), { addSuffix: true })
  } catch {
    return '—'
  }
}

export function addDays(iso: string, days: number) {
  const d = parseISO(iso)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString()
}
