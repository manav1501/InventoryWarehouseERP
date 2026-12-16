export function createId(prefix: string) {
  const time = Date.now().toString(36)
  const rand = Math.random().toString(36).slice(2, 8)
  return `${prefix}_${time}${rand}`
}

/** Generate an id that is not already present in `existing`. */
export function createUniqueId(prefix: string, existing: Iterable<string>) {
  const taken = existing instanceof Set ? existing : new Set(existing)
  let id = createId(prefix)
  let guard = 0
  while (taken.has(id) && guard < 50) {
    id = createId(prefix)
    guard += 1
  }
  if (taken.has(id)) throw new Error(`Unable to allocate unique id for prefix ${prefix}`)
  return id
}

export function padSeq(n: number, width = 5) {
  return String(n).padStart(width, '0')
}
