import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { NotificationKind } from '@/types'

export type ThemeMode = 'light' | 'dark'
export type Density = 'comfortable' | 'compact'
export type DateFormatPref = 'dd-MMM-yyyy' | 'dd/MM/yyyy' | 'yyyy-MM-dd'

export type NotificationPrefs = Record<NotificationKind, boolean>

const DEFAULT_NOTIF_PREFS: NotificationPrefs = {
  low_stock: true,
  out_of_stock: true,
  expiry: true,
  pending_approval: true,
  po_alert: true,
  so_alert: true,
  transfer_alert: true,
  receiving: true,
  system: true,
}

interface SettingsStore {
  theme: ThemeMode
  density: Density
  sidebarCollapsed: boolean
  warehouseId: string
  timezone: string
  dateFormat: DateFormatPref
  numberLocale: string
  currency: 'INR'
  logoDataUrl: string | null
  taxInclusive: boolean
  allowNegativeStock: boolean
  /** When false, GRN qty cannot exceed outstanding PO line qty. */
  allowOverReceive: boolean
  reorderAlerts: boolean
  adjustmentConfirmThreshold: number
  notificationPrefs: NotificationPrefs
  setTheme: (theme: ThemeMode) => void
  toggleTheme: () => void
  setDensity: (density: Density) => void
  setSidebarCollapsed: (collapsed: boolean) => void
  toggleSidebar: () => void
  setWarehouseId: (warehouseId: string) => void
  setTimezone: (timezone: string) => void
  setDateFormat: (dateFormat: DateFormatPref) => void
  setNumberLocale: (numberLocale: string) => void
  setLogoDataUrl: (logoDataUrl: string | null) => void
  setTaxInclusive: (taxInclusive: boolean) => void
  setAllowNegativeStock: (allowNegativeStock: boolean) => void
  setAllowOverReceive: (allowOverReceive: boolean) => void
  setReorderAlerts: (reorderAlerts: boolean) => void
  setAdjustmentConfirmThreshold: (adjustmentConfirmThreshold: number) => void
  setNotificationPrefs: (notificationPrefs: NotificationPrefs) => void
  patchNotificationPref: (kind: NotificationKind, enabled: boolean) => void
  replacePreferences: (partial: {
    theme?: ThemeMode
    density?: Density
    timezone?: string
    dateFormat?: DateFormatPref
    numberLocale?: string
    taxInclusive?: boolean
    allowNegativeStock?: boolean
    allowOverReceive?: boolean
    reorderAlerts?: boolean
    adjustmentConfirmThreshold?: number
    warehouseId?: string
    logoDataUrl?: string | null
    notificationPrefs?: NotificationPrefs
    sidebarCollapsed?: boolean
  }) => void
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set, get) => ({
      theme: 'light',
      density: 'comfortable',
      sidebarCollapsed: false,
      warehouseId: 'all',
      timezone: 'Asia/Kolkata',
      dateFormat: 'dd-MMM-yyyy',
      numberLocale: 'en-IN',
      currency: 'INR',
      logoDataUrl: null,
      taxInclusive: false,
      allowNegativeStock: false,
      allowOverReceive: false,
      reorderAlerts: true,
      adjustmentConfirmThreshold: 50,
      notificationPrefs: { ...DEFAULT_NOTIF_PREFS },
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set({ theme: get().theme === 'light' ? 'dark' : 'light' }),
      setDensity: (density) => set({ density }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebar: () => set({ sidebarCollapsed: !get().sidebarCollapsed }),
      setWarehouseId: (warehouseId) => set({ warehouseId }),
      setTimezone: (timezone) => set({ timezone }),
      setDateFormat: (dateFormat) => set({ dateFormat }),
      setNumberLocale: (numberLocale) => set({ numberLocale }),
      setLogoDataUrl: (logoDataUrl) => set({ logoDataUrl }),
      setTaxInclusive: (taxInclusive) => set({ taxInclusive }),
      setAllowNegativeStock: (allowNegativeStock) => set({ allowNegativeStock }),
      setAllowOverReceive: (allowOverReceive) => set({ allowOverReceive }),
      setReorderAlerts: (reorderAlerts) => set({ reorderAlerts }),
      setAdjustmentConfirmThreshold: (adjustmentConfirmThreshold) => set({ adjustmentConfirmThreshold }),
      setNotificationPrefs: (notificationPrefs) => set({ notificationPrefs }),
      patchNotificationPref: (kind, enabled) =>
        set({ notificationPrefs: { ...get().notificationPrefs, [kind]: enabled } }),
      replacePreferences: (partial) => set(partial),
    }),
    {
      name: 'stockflow:settings',
      partialize: (state) => ({
        theme: state.theme,
        density: state.density,
        sidebarCollapsed: state.sidebarCollapsed,
        warehouseId: state.warehouseId,
        timezone: state.timezone,
        dateFormat: state.dateFormat,
        numberLocale: state.numberLocale,
        currency: state.currency,
        logoDataUrl: state.logoDataUrl,
        taxInclusive: state.taxInclusive,
        allowNegativeStock: state.allowNegativeStock,
        allowOverReceive: state.allowOverReceive,
        reorderAlerts: state.reorderAlerts,
        adjustmentConfirmThreshold: state.adjustmentConfirmThreshold,
        notificationPrefs: state.notificationPrefs,
      }),
    },
  ),
)

export { DEFAULT_NOTIF_PREFS }
