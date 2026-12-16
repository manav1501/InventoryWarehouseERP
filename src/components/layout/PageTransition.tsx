import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'

/** Lightweight route enter — no exit wait (keeps sidebar nav snappy). */
export function PageTransition({ children }: { children: ReactNode }) {
  const location = useLocation()
  return (
    <div key={location.pathname} className="sf-page-enter min-h-full">
      {children}
    </div>
  )
}
