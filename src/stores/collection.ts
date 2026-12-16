type WithId = { id: string }
type SoftDeletable = WithId & { deletedAt?: string | null; updatedAt?: string }

export function upsertById<T extends WithId>(rows: T[], row: T): T[] {
  const idx = rows.findIndex((r) => r.id === row.id)
  if (idx < 0) return [...rows, row]
  const next = rows.slice()
  next[idx] = row
  return next
}

export function softDeleteById<T extends SoftDeletable>(rows: T[], id: string, at = new Date().toISOString()): T[] {
  return rows.map((r) => (r.id === id ? { ...r, deletedAt: at, updatedAt: at } : r))
}

export function removeByIds<T extends WithId>(rows: T[], ids: string[]): T[] {
  const set = new Set(ids)
  return rows.filter((r) => !set.has(r.id))
}

export function searchByText<T>(rows: T[], query: string, fields: ((row: T) => string | null | undefined)[]) {
  const q = query.trim().toLowerCase()
  if (!q) return rows
  return rows.filter((row) => fields.some((fn) => (fn(row) ?? '').toLowerCase().includes(q)))
}

export function bulkPatchByIds<T extends WithId>(rows: T[], ids: string[], patch: Partial<T>): T[] {
  const set = new Set(ids)
  return rows.map((r) => (set.has(r.id) ? { ...r, ...patch } : r))
}
