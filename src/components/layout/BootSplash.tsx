import { motion, useReducedMotion } from 'framer-motion'
import { Boxes, Package, Shield, Warehouse } from 'lucide-react'
import { Logo } from '@/components/common/chrome'

const PHASES = [
  'Hydrating workspace',
  'Syncing warehouses',
  'Preparing inventory ledger',
  'Ready to operate',
]

const FLOATS = [
  { Icon: Package, x: '12%', y: '22%', delay: 0 },
  { Icon: Warehouse, x: '78%', y: '18%', delay: 0.4 },
  { Icon: Boxes, x: '18%', y: '72%', delay: 0.8 },
  { Icon: Shield, x: '82%', y: '68%', delay: 1.1 },
]

export function BootSplash() {
  const reduce = useReducedMotion()

  return (
    <div
      className="relative grid min-h-screen place-items-center overflow-hidden bg-[#070e18] text-white"
      role="status"
      aria-live="polite"
      aria-busy
      aria-label="Preparing STOCKFLOW"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,rgb(47_107_255/0.28),transparent_55%)]" aria-hidden />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_80%_80%,rgb(15_159_110/0.12),transparent_45%)]" aria-hidden />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgb(255 255 255 / 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgb(255 255 255 / 0.08) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse at center, black 25%, transparent 75%)',
        }}
        aria-hidden
      />

      {!reduce
        ? FLOATS.map(({ Icon, x, y, delay }) => (
            <motion.div
              key={x + y}
              aria-hidden
              className="pointer-events-none absolute grid h-11 w-11 place-items-center rounded-[14px] border border-white/10 bg-white/[0.04] text-white/35 backdrop-blur-sm"
              style={{ left: x, top: y }}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: [0.25, 0.55, 0.25], y: [0, -10, 0], scale: [0.95, 1, 0.95] }}
              transition={{ duration: 4.2, delay, repeat: Infinity, ease: 'easeInOut' }}
            >
              <Icon size={18} />
            </motion.div>
          ))
        : null}

      <div className="relative z-[1] mx-auto flex w-full max-w-md flex-col items-center px-6 text-center">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          {!reduce ? (
            <motion.span
              aria-hidden
              className="absolute -inset-8 rounded-full bg-[radial-gradient(circle,rgb(47_107_255/0.35),transparent_70%)]"
              animate={{ opacity: [0.35, 0.75, 0.35], scale: [0.92, 1.08, 0.92] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            />
          ) : null}
          <div className="relative rounded-[20px] border border-white/10 bg-white/[0.04] px-5 py-4 shadow-[0_30px_80px_rgb(0_0_0/0.45)] backdrop-blur-xl">
            <Logo inverse />
          </div>
        </motion.div>

        <motion.p
          initial={reduce ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: reduce ? 0 : 0.15, duration: 0.45 }}
          className="mt-8 font-serif text-3xl tracking-tight"
        >
          STOCKFLOW
        </motion.p>
        <motion.p
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: reduce ? 0 : 0.25 }}
          className="mt-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45"
        >
          Intelligent Inventory · Seamless Operations
        </motion.p>

        <div className="mt-10 w-full max-w-xs">
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#2F6BFF] via-[#5B8CFF] to-[#0F9F6E]"
              initial={reduce ? { width: '70%' } : { width: '8%' }}
              animate={reduce ? undefined : { width: ['8%', '42%', '68%', '88%', '96%'] }}
              transition={reduce ? undefined : { duration: 2.4, repeat: Infinity, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <div className="mt-4 space-y-1.5" aria-hidden={Boolean(reduce)}>
            {PHASES.map((phase, i) => (
              <motion.p
                key={phase}
                className="text-xs text-white/55"
                initial={reduce ? false : { opacity: 0, x: -6 }}
                animate={
                  reduce
                    ? { opacity: i === 0 ? 1 : 0.35 }
                    : { opacity: [0.25, 1, 0.35], x: 0 }
                }
                transition={
                  reduce
                    ? undefined
                    : { duration: 2.4, delay: i * 0.35, repeat: Infinity, ease: 'easeInOut' }
                }
              >
                {phase}
              </motion.p>
            ))}
          </div>
        </div>

        <motion.p
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: reduce ? 0 : 0.4 }}
          className="mt-10 max-w-xs text-[11px] leading-relaxed text-white/35"
        >
          Preparing your workspace. If this stays open, refresh once — local data recovers automatically.
        </motion.p>
      </div>
    </div>
  )
}
