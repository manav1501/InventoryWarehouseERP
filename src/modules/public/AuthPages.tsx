import { zodResolver } from '@hookform/resolvers/zod'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronDown, Eye, EyeOff, KeyRound, Lock, Mail, Search, ShieldCheck, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { Logo } from '@/components/common/chrome'
import { InlineLoader } from '@/components/common/skeletons'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Field, SelectInput, TextInput } from '@/components/ui/field'
import { Checkbox } from '@/components/ui/primitives'
import { DEMO_ACCOUNTS, DEMO_OTP, DEMO_PASSWORD, type DemoAccount } from '@/config/demoAccounts'
import { ROLE_FOCUS, ROLE_HOME, ROLE_LABEL } from '@/config/permissions'
import { cn } from '@/lib/cn'
import { run } from '@/lib/run'
import { passwordStrength, validatePassword } from '@/lib/password'
import {
  completePasswordReset,
  completeProfileSetup,
  inspectPasswordReset,
  login,
  logout,
  requestPasswordReset,
  resendOtp,
  verifyOtp,
} from '@/lib/services/operations'
import { useAuthStore } from '@/stores/authStore'
import { useDomainStore } from '@/stores/domainStore'
import { useSettingsStore } from '@/stores/settingsStore'

const AVATAR_TONES = [
  'bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300',
  'bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
  'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
  'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  'bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300',
  'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
  'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300',
  'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300',
  'bg-teal-100 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300',
]

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function SeededAccountsPanel({
  selectedEmail,
  onUse,
}: {
  selectedEmail: string
  onUse: (account: DemoAccount) => void
}) {
  const reduce = useReducedMotion()
  const [open, setOpen] = useState(true)
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return DEMO_ACCOUNTS
    return DEMO_ACCOUNTS.filter((a) => {
      const role = ROLE_LABEL[a.roleKey].toLowerCase()
      return a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q) || a.title.toLowerCase().includes(q) || role.includes(q)
    })
  }, [query])

  return (
    <div className="sf-surface sf-surface--lg mb-5 overflow-hidden">
      <button
        type="button"
        className="flex w-full items-center gap-2.5 px-4 py-3.5 text-left outline-none transition hover:bg-muted/40 focus-visible:bg-muted/50"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Sparkles size={16} className="shrink-0 text-[#E11D48]" />
        <span className="text-sm font-semibold tracking-tight">Quick accounts</span>
        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Sample
        </span>
        <ChevronDown size={16} className={cn('ml-auto shrink-0 text-muted-foreground transition', open && 'rotate-180')} />
      </button>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={reduce ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-border px-4 pb-4 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">Select a role to fill credentials.</p>
                <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <KeyRound size={12} className="text-secondary" />
                  <span className="mono font-medium text-foreground">{DEMO_PASSWORD}</span>
                </p>
              </div>

              <label className="relative mt-3 block">
                <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter by name, role, or email…"
                  className="h-10 w-full rounded-[12px] border border-border bg-muted/40 pl-9 pr-3 text-sm outline-none transition placeholder:text-muted-foreground focus:border-secondary/40 focus:bg-card focus:ring-2 focus:ring-secondary/20"
                />
              </label>

              <ul className="mt-3 max-h-[220px] space-y-2 overflow-auto pr-0.5 [scrollbar-width:thin]">
                {filtered.length === 0 ? (
                  <li className="rounded-[12px] border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">
                    No roles match “{query}”.
                  </li>
                ) : (
                  filtered.map((account, index) => {
                    const active = selectedEmail.toLowerCase() === account.email.toLowerCase()
                    const tone = AVATAR_TONES[index % AVATAR_TONES.length]
                    return (
                      <li key={account.email}>
                        <div
                          className={cn(
                            'flex items-center gap-3 rounded-[12px] border bg-card px-3 py-2.5 transition',
                            active ? 'border-secondary/45 shadow-sm' : 'border-border hover:border-border/80 hover:bg-muted/30',
                          )}
                        >
                          <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-full text-[11px] font-semibold', tone)}>
                            {initials(account.name)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold tracking-tight">{account.name}</p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {ROLE_LABEL[account.roleKey]} · {account.email}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-secondary-text">
                              {ROLE_FOCUS[account.roleKey]}
                            </p>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant={active ? 'secondary' : 'outline'}
                            className="shrink-0"
                            onClick={() => onUse(account)}
                          >
                            {active ? 'Selected' : 'Use'}
                          </Button>
                        </div>
                      </li>
                    )
                  })
                )}
              </ul>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

function AuthFrame({ title, children, wide, subtitle }: { title: string; children: React.ReactNode; wide?: boolean; subtitle?: string }) {
  const reduce = useReducedMotion()

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(280px,0.42fr)_1fr]">
      <a
        href="#auth-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[80] focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:shadow-lg"
      >
        Skip to content
      </a>
      <aside className="sf-sidebar relative hidden flex-col justify-between overflow-hidden p-8 lg:flex xl:p-10">
        {!reduce ? (
          <>
            <motion.div
              aria-hidden
              className="pointer-events-none absolute -left-16 top-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgb(47_107_255/0.35),transparent_70%)]"
              animate={{ opacity: [0.45, 0.8, 0.45], scale: [1, 1.08, 1] }}
              transition={{ duration: 10, repeat: Infinity }}
            />
            <motion.div
              aria-hidden
              className="pointer-events-none absolute -right-10 bottom-10 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgb(15_159_110/0.22),transparent_70%)]"
              animate={{ y: [0, -16, 0] }}
              transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
            />
          </>
        ) : null}
        <div className="relative">
          <Logo inverse />
          <p className="mt-10 font-serif text-3xl leading-tight text-white xl:text-4xl">Intelligent Inventory. Seamless Operations.</p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
            Multi-warehouse stock, GST-aware buying, and role-based fulfillment in one workspace.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-white/75">
            {[
              'Role-based access across modules',
              'Password Demo@123 · OTP 123456',
              'Secure session with verification code',
            ].map((line) => (
              <li key={line} className="flex items-start gap-2">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#5B8CFF]" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs leading-relaxed text-white/40">
          STOCKFLOW ERP · Intelligent Inventory. Seamless Operations.
        </p>
      </aside>

      <main id="auth-content" tabIndex={-1} className="relative flex items-center justify-center bg-background px-5 py-10 outline-none sm:px-8">
        <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
          <ThemeToggle variant="outline" />
        </div>
        <motion.div
          initial={reduce ? undefined : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className={cn('w-full', wide ? 'max-w-3xl' : 'max-w-[420px]')}
        >
          <Link to="/" className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:underline">
            <ArrowLeft size={14} aria-hidden />
            Back to STOCKFLOW
          </Link>
          <div className="mt-5 lg:hidden">
            <Logo />
          </div>
          <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-[2rem]">{title}</h1>
          {subtitle ? <p className="mt-2 text-sm leading-relaxed text-secondary-text">{subtitle}</p> : null}
          <div className="mt-6">{children}</div>
          <p className="mt-8 text-xs leading-relaxed text-muted-foreground">
            Sample access · password <span className="mono font-medium text-foreground">{DEMO_PASSWORD}</span> · OTP{' '}
            <span className="mono font-medium text-foreground">{DEMO_OTP}</span>
          </p>
        </motion.div>
      </main>
    </div>
  )
}

const loginSchema = z.object({
  email: z.string().email('Enter a work email.'),
  password: z.string().min(1, 'Password is required.'),
})

function afterLoginNavigate(navigate: ReturnType<typeof useNavigate>, mfaRequired: boolean) {
  if (mfaRequired) navigate('/2fa')
  else navigate('/app/profile-setup')
}

export function LoginPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const session = useAuthStore((s) => s.session)
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: params.get('email') ?? 'admin@stockflow.demo',
      password: params.get('fill') === '1' ? DEMO_PASSWORD : '',
    },
  })

  useEffect(() => {
    const email = params.get('email')
    if (email) form.setValue('email', email)
    if (params.get('fill') === '1') form.setValue('password', DEMO_PASSWORD)
  }, [params, form])

  if (session?.mfaVerified) return <Navigate to="/app" replace />
  if (session && !session.mfaVerified) return <Navigate to="/2fa" replace />

  const selected = form.watch('email')

  return (
    <AuthFrame title="Welcome back" subtitle="Choose a quick account or sign in with your work email.">
      <SeededAccountsPanel
        selectedEmail={selected}
        onUse={(account) => {
          form.setValue('email', account.email)
          form.setValue('password', DEMO_PASSWORD)
        }}
      />

      <form
        className="space-y-4"
        onSubmit={form.handleSubmit(async (values) => {
          setSubmitting(true)
          try {
            let mfaRequired = true
            const ok = run(() => {
              mfaRequired = login(values.email, values.password).mfaRequired
            })
            if (ok) afterLoginNavigate(navigate, mfaRequired)
          } finally {
            setSubmitting(false)
          }
        })}
      >
        <div className="relative">
          <Mail size={15} className="pointer-events-none absolute left-3 top-[30px] z-[1] text-muted-foreground" aria-hidden />
          <Field label="Work email" error={form.formState.errors.email?.message}>
            <TextInput type="email" autoComplete="username" className="pl-9" {...form.register('email')} />
          </Field>
        </div>
        <div className="relative">
          <Lock size={15} className="pointer-events-none absolute left-3 top-[30px] z-[1] text-muted-foreground" aria-hidden />
          <Field label="Password" error={form.formState.errors.password?.message}>
            <TextInput
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className="pl-9 pr-10"
              {...form.register('password')}
            />
          </Field>
          <button
            type="button"
            className="absolute right-2 top-[26px] grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword((v) => !v)}
          >
            {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
        <div className="flex items-center justify-between gap-2 text-sm">
          <Link className="text-secondary hover:underline" to="/forgot-password">
            Forgot password?
          </Link>
          <button
            type="button"
            className="text-xs text-muted-foreground hover:text-foreground"
            onClick={() => form.setValue('password', DEMO_PASSWORD)}
          >
            Use sample password
          </button>
        </div>
        <Button type="submit" className="group w-full" size="lg" disabled={submitting}>
          {submitting ? 'Checking…' : 'Continue'}
          {!submitting ? <ArrowRight size={16} className="transition group-hover:translate-x-0.5" /> : null}
        </Button>
      </form>

      <div className="mt-5 flex items-start gap-2 rounded-[12px] border border-border bg-muted/40 px-3 py-2.5 text-xs text-secondary-text">
        <ShieldCheck size={14} className="mt-0.5 shrink-0 text-secondary" />
        <p>
          After password check you will enter a verification code. Sample OTP:{' '}
          <span className="mono font-medium">{DEMO_OTP}</span>.
        </p>
      </div>
    </AuthFrame>
  )
}

/** Public self-serve register removed — Super Admin creates users under People. */
export function RegisterPage() {
  return <Navigate to="/login" replace />
}

/** @deprecated Alias kept for old /demo bookmarks */
export function DemoPage() {
  return <Navigate to="/login" replace />
}

export function TwoFactorPage() {
  const navigate = useNavigate()
  const session = useAuthStore((s) => s.session)
  const otpExpiresAt = useAuthStore((s) => s.otpExpiresAt)
  const otpAttempts = useAuthStore((s) => s.otpAttempts)
  const [code, setCode] = useState('')
  const [remember, setRemember] = useState(true)
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [now, setNow] = useState(Date.now())
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const secondsLeft = useMemo(() => {
    if (!otpExpiresAt) return 0
    return Math.max(0, Math.ceil((new Date(otpExpiresAt).getTime() - now) / 1000))
  }, [otpExpiresAt, now])

  const users = useDomainStore((s) => s.data.users)
  const roleUser = users.find((u) => u.id === session?.userId)
  const home = roleUser ? ROLE_HOME[roleUser.roleKey] : '/app'

  if (!session) return <Navigate to="/login" replace />
  if (session.mfaVerified) return <Navigate to={session.profileComplete ? home : '/app/profile-setup'} replace />

  return (
    <AuthFrame title="Verification code" subtitle={`Enter the code sent for this session. Sample OTP: ${DEMO_OTP}.`}>
      <div className="mb-4 rounded-[12px] border border-border bg-muted/50 px-3 py-2.5 text-xs text-secondary-text">
        {secondsLeft > 0 ? (
          <span>
            Code expires in{' '}
            <span className="mono font-semibold tabular">
              {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
            </span>
          </span>
        ) : (
          <span className="text-danger">Code expired — resend a new OTP.</span>
        )}
        {otpAttempts > 0 ? <span className="ml-2">· Attempts used {otpAttempts}/5</span> : null}
      </div>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault()
          setError(null)
          setLoading(true)
          await new Promise((r) => setTimeout(r, 450))
          try {
            const ok = run(() => verifyOtp(code, remember))
            if (ok) navigate('/app/profile-setup')
            else setError('Verification failed.')
          } finally {
            setLoading(false)
          }
        }}
      >
        <Field label="6-digit code" error={error ?? undefined}>
          <TextInput
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-label="Verification code"
            className="mono text-center text-lg tracking-[0.35em]"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, '').slice(0, 6))
              setError(null)
            }}
            maxLength={6}
            disabled={loading}
          />
        </Field>
        <label className="flex items-center gap-2 text-sm text-secondary-text">
          <Checkbox checked={remember} onCheckedChange={setRemember} aria-label="Remember this browser" />
          Remember this browser for 14 days (skip OTP next time)
        </label>
        <Button type="submit" className="w-full" size="lg" disabled={loading || code.length < 6}>
          {loading ? <InlineLoader label="Verifying…" /> : 'Enter STOCKFLOW'}
        </Button>
      </form>
      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={resending}
          onClick={() => {
            setResending(true)
            const ok = run(() => resendOtp(), 'code resent')
            if (ok) {
              setCode('')
              setError(null)
            }
            setResending(false)
          }}
        >
          {resending ? 'Resending…' : 'Resend OTP'}
        </Button>
        <button
          type="button"
          className="text-xs text-secondary hover:underline"
          onClick={() => {
            logout()
            navigate('/login')
          }}
        >
          Use a different account
        </button>
      </div>
    </AuthFrame>
  )
}

export function ForgotPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('admin@stockflow.demo')
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<{ issued: boolean; token?: string; email: string } | null>(null)

  return (
    <AuthFrame
      title="Reset password"
      subtitle="Enter the work email on your account. We’ll issue a one-time reset link."
    >
      {!result ? (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault()
            setSending(true)
            await new Promise((r) => setTimeout(r, 450))
            let next: { issued: boolean; token?: string; email: string } | null = null
            run(() => {
              const res = requestPasswordReset(email)
              next = { issued: res.issued, token: res.issued ? res.token : undefined, email: res.email }
            })
            setSending(false)
            if (next) setResult(next)
          }}
        >
          <Field label="Work email">
            <TextInput type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
          </Field>
          <Button type="submit" className="w-full" disabled={sending}>
            {sending ? 'Issuing link…' : 'Send reset link'}
          </Button>
          <Link to="/login" className="block text-center text-sm text-secondary hover:underline">
            Back to sign in
          </Link>
        </form>
      ) : (
        <div className="sf-stack">
          <div className="rounded-[14px] border border-border bg-muted/30 px-4 py-3 text-sm">
            <p className="font-medium text-foreground">Reset link ready</p>
            <p className="mt-1 text-secondary-text">
              If <span className="mono">{result.email}</span> has an active account, open the secure reset below. Links expire in 30
              minutes and can be used once.
            </p>
          </div>
          {result.issued && result.token ? (
            <Button
              className="w-full"
              onClick={() => navigate(`/reset-password?token=${encodeURIComponent(result.token!)}`)}
            >
              Open secure reset
              <ArrowRight size={16} />
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground">No active account matched that email. Ask Super Admin to create or activate you.</p>
          )}
          <Button asChild variant="outline" className="w-full">
            <Link to="/login">Back to sign in</Link>
          </Button>
        </div>
      )}
    </AuthFrame>
  )
}

export function ResetPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const info = useMemo(() => (token ? inspectPasswordReset(token) : null), [token])
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [done, setDone] = useState<{ email: string } | null>(null)
  const strength = passwordStrength(password)
  const mismatch = confirm.length > 0 && password !== confirm
  const rule = validatePassword(password)

  if (done) {
    return (
      <AuthFrame title="Password updated" subtitle="Sign in with your new credentials. OTP is still required on new devices.">
        <div className="sf-stack">
          <p className="rounded-[14px] border border-border bg-muted/30 px-4 py-3 text-sm text-secondary-text">
            Account <span className="mono font-medium text-foreground">{done.email}</span> is ready. Remembered devices for this
            user were cleared.
          </p>
          <Button asChild className="w-full" size="lg">
            <Link to={`/login?email=${encodeURIComponent(done.email)}`}>Continue to sign in</Link>
          </Button>
        </div>
      </AuthFrame>
    )
  }

  return (
    <AuthFrame
      title="Choose a new password"
      subtitle={info ? `Resetting access for ${info.name} · ${info.email}` : 'This reset link is missing or no longer valid.'}
    >
      {info ? (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (rule || mismatch) return
            let email = ''
            const ok = run(() => {
              email = completePasswordReset(token, password).email
            }, 'Password updated')
            if (ok) setDone({ email })
          }}
        >
          <div className="relative">
            <Field label="New password" error={password ? rule ?? undefined : undefined}>
              <TextInput
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                className="pr-10"
                required
              />
            </Field>
            <button
              type="button"
              className="absolute right-2 top-[26px] grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-muted"
              aria-label={show ? 'Hide password' : 'Show password'}
              onClick={() => setShow((v) => !v)}
            >
              {show ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          <div className="space-y-1.5">
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${(strength.score / 4) * 100}%`,
                  background:
                    strength.score <= 1 ? 'var(--sf-danger, #dc2626)' : strength.score === 2 ? '#d97706' : 'var(--sf-accent, #059669)',
                }}
              />
            </div>
            <ul className="grid gap-1 sm:grid-cols-2">
              {strength.checks.map((c) => (
                <li key={c.id} className={cn('text-[11px]', c.ok ? 'text-accent' : 'text-muted-foreground')}>
                  {c.ok ? '✓' : '○'} {c.label}
                </li>
              ))}
            </ul>
          </div>
          <Field label="Confirm password" error={mismatch ? 'Passwords do not match.' : undefined}>
            <TextInput
              type={show ? 'text' : 'password'}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              required
            />
          </Field>
          <Button type="submit" className="w-full" size="lg" disabled={Boolean(rule) || mismatch || !password}>
            Update password
          </Button>
          <button type="button" className="w-full text-center text-sm text-secondary hover:underline" onClick={() => navigate('/forgot-password')}>
            Request a new link
          </button>
        </form>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-danger">This reset link is invalid or has expired.</p>
          <Button asChild variant="outline" className="w-full">
            <Link to="/forgot-password">Start again</Link>
          </Button>
        </div>
      )}
    </AuthFrame>
  )
}

export function ProfileSetupPage() {
  const navigate = useNavigate()
  const session = useAuthStore((s) => s.session)
  const users = useDomainStore((s) => s.data.users)
  const warehouses = useDomainStore((s) => s.data.warehouses)
  const user = users.find((u) => u.id === session?.userId)
  const [displayName, setDisplayName] = useState(user?.name ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [warehouseId, setWarehouseId] = useState(user?.warehouseIds[0] ?? warehouses[0]?.id ?? 'all')
  const [saving, setSaving] = useState(false)

  const home = user ? ROLE_HOME[user.roleKey] : '/app'

  if (!session) return <Navigate to="/login" replace />
  if (!session.mfaVerified) return <Navigate to="/2fa" replace />
  if (session.profileComplete) return <Navigate to={home} replace />

  return (
    <AuthFrame
      title="Profile setup"
      subtitle={user ? ROLE_FOCUS[user.roleKey] : 'Optional. Confirm how you appear in audit entries and set a default warehouse.'}
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          setSaving(true)
          const ok = run(
            () =>
              completeProfileSetup({
                displayName,
                phone,
                preferredWarehouseId: warehouseId === 'all' ? warehouses[0]?.id ?? '' : warehouseId,
              }),
            'Profile saved',
          )
          setSaving(false)
          if (ok) navigate(home)
        }}
      >
        <Field label="Display name">
          <TextInput value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        </Field>
        <Field label="Phone">
          <TextInput value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Field>
        <Field label="Preferred warehouse">
          <SelectInput value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </SelectInput>
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save and enter'}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              useAuthStore.getState().completeProfile()
              useSettingsStore.getState().setWarehouseId(warehouseId === 'all' ? 'all' : warehouseId)
              navigate(home)
            }}
          >
            Skip for now
          </Button>
        </div>
      </form>
    </AuthFrame>
  )
}

export function AccessDeniedPage() {
  return (
    <AuthFrame title="Access denied">
      <p className="text-sm text-secondary-text">
        Your role cannot open that module. Choose another workspace area or switch account.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button asChild>
          <Link to="/app">Back to overview</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/login">Switch account</Link>
        </Button>
      </div>
    </AuthFrame>
  )
}

export function SessionExpiredPage() {
  const clear = useAuthStore((s) => s.logout)
  useEffect(() => {
    clear()
  }, [clear])
  return (
    <AuthFrame title="Session expired">
      <p className="text-sm text-secondary-text">The session window closed. Sign in again to continue with the same company data.</p>
      <Button asChild className="mt-4">
        <Link to="/login">Sign in</Link>
      </Button>
    </AuthFrame>
  )
}
