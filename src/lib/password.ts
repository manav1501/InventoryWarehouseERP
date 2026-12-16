/** Password strength rules for workspace credentials. */

export const PASSWORD_MIN = 8

export function validatePassword(password: string): string | null {
  const value = password ?? ''
  if (value.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`
  if (!/[a-z]/.test(value)) return 'Include a lowercase letter.'
  if (!/[A-Z]/.test(value)) return 'Include an uppercase letter.'
  if (!/[0-9]/.test(value)) return 'Include a number.'
  if (!/[^A-Za-z0-9]/.test(value)) return 'Include a symbol (e.g. @ # !).'
  return null
}

export type PasswordStrength = {
  score: 0 | 1 | 2 | 3 | 4
  label: 'Too weak' | 'Weak' | 'Fair' | 'Strong' | 'Excellent'
  checks: { id: string; label: string; ok: boolean }[]
}

export function passwordStrength(password: string): PasswordStrength {
  const value = password ?? ''
  const checks = [
    { id: 'len', label: `${PASSWORD_MIN}+ characters`, ok: value.length >= PASSWORD_MIN },
    { id: 'lower', label: 'Lowercase letter', ok: /[a-z]/.test(value) },
    { id: 'upper', label: 'Uppercase letter', ok: /[A-Z]/.test(value) },
    { id: 'digit', label: 'Number', ok: /[0-9]/.test(value) },
    { id: 'symbol', label: 'Symbol', ok: /[^A-Za-z0-9]/.test(value) },
  ]
  const passed = checks.filter((c) => c.ok).length
  const score = (passed === 0 ? 0 : passed <= 2 ? 1 : passed === 3 ? 2 : passed === 4 ? 3 : 4) as PasswordStrength['score']
  const label: PasswordStrength['label'] =
    score === 0 ? 'Too weak' : score === 1 ? 'Weak' : score === 2 ? 'Fair' : score === 3 ? 'Strong' : 'Excellent'
  return { score, label, checks }
}
