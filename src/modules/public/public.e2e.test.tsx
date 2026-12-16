import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { DEMO_OTP, DEMO_PASSWORD } from '@/config/demoAccounts'
import { LandingPage } from '@/modules/public/LandingPage'
import { LoginPage, TwoFactorPage } from '@/modules/public/AuthPages'
import { buildSeed } from '@/seed'
import { useAuthStore } from '@/stores/authStore'
import { useDomainStore } from '@/stores/domainStore'
import { useSettingsStore } from '@/stores/settingsStore'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/2fa" element={<TwoFactorPage />} />
        <Route path="/demo" element={<div>Role gallery</div>} />
        <Route path="/register" element={<div>Register roles</div>} />
        <Route path="/app/profile-setup" element={<div>Profile setup</div>} />
        <Route path="/app" element={<div>App shell</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  useDomainStore.getState().replaceAll(buildSeed())
  useAuthStore.setState({
    session: null,
    otpAttempts: 0,
    otpIssuedAt: null,
    otpExpiresAt: null,
    rememberedDevices: [],
    resetTokens: [],
  })
  useSettingsStore.setState({ theme: 'light' })
})

describe('Landing page e2e-style', () => {
  it('shows brand tagline, login, and capabilities', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { name: /intelligent inventory\. seamless operations\./i })).toBeInTheDocument()
    expect(screen.queryAllByRole('link', { name: /^register$/i })).toHaveLength(0)
    expect(screen.getAllByRole('link', { name: /^login$/i }).length).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { name: /built for warehouse operators/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /switch to dark theme/i })).toBeInTheDocument()
  })

  it('toggles theme with icon control', async () => {
    const user = userEvent.setup()
    renderAt('/')
    await user.click(screen.getByRole('button', { name: /switch to dark theme/i }))
    expect(useSettingsStore.getState().theme).toBe('dark')
    expect(screen.getByRole('button', { name: /switch to light theme/i })).toBeInTheDocument()
  })
})

describe('Login flow e2e-style', () => {
  it('fills a role chip and continues to OTP', async () => {
    const user = userEvent.setup()
    renderAt('/login')

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: /^use$/i })[0])

    const email = screen.getByRole('textbox', { name: /work email/i }) as HTMLInputElement
    expect(email.value).toMatch(/@stockflow\.demo/i)

    const password = document.querySelector('input[type="password"], input[autocomplete="current-password"]') as HTMLInputElement
    expect(password).toBeTruthy()
    expect(password.value).toBe(DEMO_PASSWORD)

    await user.click(screen.getByRole('button', { name: /^continue$/i }))
    expect(await screen.findByRole('heading', { name: /verification code/i })).toBeInTheDocument()
  })

  it('verifies OTP and reaches profile setup', async () => {
    const user = userEvent.setup()
    useAuthStore.getState().beginSession(
      useDomainStore.getState().data.users.find((u) => u.email === 'admin@stockflow.demo')!.id,
    )
    renderAt('/2fa')

    await user.type(screen.getByRole('textbox', { name: /verification code/i }), DEMO_OTP)
    await user.click(screen.getByRole('button', { name: /enter stockflow/i }))
    expect(await screen.findByText(/profile setup/i)).toBeInTheDocument()
    expect(useAuthStore.getState().session?.mfaVerified).toBe(true)
  })

  it('rejects a wrong OTP', async () => {
    const user = userEvent.setup()
    useAuthStore.getState().beginSession(
      useDomainStore.getState().data.users.find((u) => u.email === 'admin@stockflow.demo')!.id,
    )
    renderAt('/2fa')
    await user.type(screen.getByRole('textbox', { name: /verification code/i }), '000000')
    await user.click(screen.getByRole('button', { name: /enter stockflow/i }))
    expect(useAuthStore.getState().session?.mfaVerified).toBe(false)
    expect(screen.getByRole('heading', { name: /verification code/i })).toBeInTheDocument()
  })
})
