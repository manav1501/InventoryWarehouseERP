import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import {
  ArrowRight,
  BarChart3,
  Boxes,
  Building2,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  LogIn,
  MapPin,
  Menu,
  Package,
  QrCode,
  Shield,
  Truck,
  X,
} from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Logo, Money } from '@/components/common/chrome'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { HeroBackgroundVideo } from '@/components/landing/HeroMedia'
import { Button } from '@/components/ui/button'
import { fadeUp, staggerChildren } from '@/lib/motion'
import { stockValue } from '@/lib/selectors'
import { useDomainStore } from '@/stores/domainStore'
import { cn } from '@/lib/cn'

const NAV = [
  { label: 'Capabilities', href: '#capabilities' },
  { label: 'Network', href: '#network' },
  { label: 'Flow', href: '#flow' },
  { label: 'Access', href: '#access' },
  { label: 'FAQ', href: '#faq' },
]

const FAQ = [
  {
    q: 'Who is STOCKFLOW built for?',
    a: 'Warehouse and inventory teams running multi-site stock, GST-aware buying, transfers, and role-based fulfillment across Indian operations.',
  },
  {
    q: 'How does available stock stay accurate?',
    a: 'Available = on hand − reserved − damaged − quarantined. Inter-warehouse transfers leave the source on dispatch and land at the destination only on receive — never double-counted.',
  },
  {
    q: 'How do I explore different roles?',
    a: 'Sign in with a sample role, then enter OTP 123456. Password for sample accounts is Demo@123. Super Admin can create additional users.',
  },
  {
    q: 'Does STOCKFLOW support Indian GST?',
    a: 'Yes. GSTIN, CGST/SGST/IGST splits, and tax lines are built into purchase, sales, and finance documents for Indian company workflows.',
  },
]

const FLOW = [
  { step: '01', title: 'Requisition', body: 'Raise demand from warehouse or operations with SKU, qty, and need-by date.' },
  { step: '02', title: 'Purchase order', body: 'Approve supplier pricing with GSTIN-aware CGST/SGST or IGST lines.' },
  { step: '03', title: 'Goods receipt', body: 'Partial GRNs update on-hand, weighted average cost, and batch/serial where required.' },
  { step: '04', title: 'Putaway & transfer', body: 'Move stock across Mumbai → Pune → Bengaluru without inventing quantity.' },
  { step: '05', title: 'Pick & ship', body: 'Reserve against sales orders, pick, then ship — available drops only when reserved.' },
  { step: '06', title: 'Invoice & audit', body: 'Tax lines, receivables aging, and an append-only audit trail close the loop.' },
]

export function LandingPage() {
  const reduce = useReducedMotion()
  const data = useDomainStore((s) => s.data)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const heroRef = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const heroY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 140])
  const heroScale = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 1.14])
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, reduce ? 1 : 0.2])
  const titleWords = ['Intelligent', 'Inventory.', 'Seamless', 'Operations.']

  const sites = data.warehouses.length

  const warehouseBars = useMemo(() => {
    const rows = data.warehouses.map((w) => ({
      ...w,
      value: stockValue(data.balances.filter((b) => b.warehouseId === w.id)),
    }))
    const max = Math.max(...rows.map((r) => r.value), 1)
    return rows.map((r) => ({ ...r, pct: Math.max(10, (r.value / max) * 100) }))
  }, [data.balances, data.warehouses])

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[80] focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:shadow-lg"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-border/50 bg-[color-mix(in_srgb,var(--sf-bg)_72%,transparent)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5 sm:px-6 md:px-8">
          <Logo />
          <nav className="hidden flex-1 items-center justify-center gap-8 text-sm text-secondary-text lg:flex" aria-label="Marketing">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="relative transition hover:text-foreground after:absolute after:-bottom-1 after:left-0 after:h-px after:w-0 after:bg-secondary after:transition-all hover:after:w-full"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link to="/login">
                <LogIn size={14} />
                Login
              </Link>
            </Button>
            <ThemeToggle />
            <Button type="button" variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu" onClick={() => setMobileOpen(true)}>
              <Menu size={18} />
            </Button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen ? (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button type="button" className="absolute inset-0 bg-[rgb(11_31_58/0.55)]" aria-label="Close menu" onClick={() => setMobileOpen(false)} />
            <motion.aside
              initial={reduce ? false : { x: 48, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={reduce ? undefined : { x: 48, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 340, damping: 30 }}
              className="absolute right-0 top-0 flex h-full w-[min(320px,88vw)] flex-col gap-2 border-l border-border bg-card p-5 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <Logo compact />
                <div className="flex items-center gap-1">
                  <ThemeToggle />
                  <Button type="button" variant="ghost" size="icon" aria-label="Close" onClick={() => setMobileOpen(false)}>
                    <X size={18} />
                  </Button>
                </div>
              </div>
              {NAV.map((item) => (
                <a key={item.href} href={item.href} className="rounded-md px-2 py-2.5 text-sm" onClick={() => setMobileOpen(false)}>
                  {item.label}
                </a>
              ))}
              <Button asChild variant="outline" className="mt-2">
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  Login
                </Link>
              </Button>
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <main id="main-content" tabIndex={-1} className="outline-none">
        {/* HERO */}
        <section ref={heroRef} className="relative min-h-[calc(100vh-64px)] overflow-hidden bg-[#070e18] text-white">
          <motion.div className="absolute inset-0" style={{ scale: heroScale }}>
            <HeroBackgroundVideo />
          </motion.div>
          <div className="absolute inset-0 bg-[linear-gradient(105deg,rgb(7_14_24/0.94)_0%,rgb(7_14_24/0.72)_42%,rgb(7_14_24/0.35)_100%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_25%,rgb(47_107_255/0.28),transparent_48%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_90%,rgb(15_159_110/0.12),transparent_40%)]" />

          {!reduce
            ? Array.from({ length: 16 }).map((_, i) => (
                <motion.span
                  key={i}
                  aria-hidden
                  className="pointer-events-none absolute h-1 w-1 rounded-full bg-white/45"
                  style={{ left: `${6 + ((i * 6) % 88)}%`, top: `${10 + ((i * 9) % 75)}%` }}
                  animate={{ y: [0, -22, 0], opacity: [0.12, 0.6, 0.12] }}
                  transition={{ duration: 3.6 + (i % 5), repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
                />
              ))
            : null}

          <motion.div
            style={{ y: heroY, opacity: heroOpacity }}
            className="relative mx-auto flex min-h-[calc(100vh-64px)] max-w-6xl items-center px-5 py-20 sm:px-6 md:px-8 md:py-24"
          >
            <motion.div
              variants={staggerChildren(reduce)}
              initial={reduce ? undefined : 'hidden'}
              animate="show"
              className="w-full max-w-2xl"
            >
              <motion.p
                variants={reduce ? undefined : fadeUp}
                className="text-[13px] font-semibold tracking-[0.22em] text-white"
              >
                STOCK<span className="text-[#7BA3FF]">FLOW</span>
              </motion.p>

              <h1
                className="mt-5 font-serif text-[clamp(2.75rem,6vw,4.5rem)] leading-[1.05] tracking-[-0.04em] text-white"
                aria-label="Intelligent Inventory. Seamless Operations."
              >
                {titleWords.map((word, i) => (
                  <motion.span
                    key={word}
                    className="mr-[0.28em] inline-block last:mr-0"
                    initial={reduce ? undefined : { opacity: 0, y: 42, rotateX: 48, filter: 'blur(12px)' }}
                    animate={{ opacity: 1, y: 0, rotateX: 0, filter: 'blur(0px)' }}
                    transition={{ duration: 0.75, delay: reduce ? 0 : 0.08 + i * 0.1, ease: [0.16, 1, 0.3, 1] }}
                    style={{ transformOrigin: '50% 100%', transformPerspective: 900 }}
                  >
                    {word}
                  </motion.span>
                ))}
              </h1>

              <motion.p variants={reduce ? undefined : fadeUp} className="mt-6 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
                Multi-warehouse stock, GST-aware buying, and role-gated fulfillment for Indian operations — without inventing quantity.
              </motion.p>

              <motion.div variants={reduce ? undefined : fadeUp} className="mt-9 flex flex-wrap items-center gap-3">
                <motion.div
                  whileHover={reduce ? undefined : { scale: 1.03 }}
                  whileTap={reduce ? undefined : { scale: 0.98 }}
                  className="rounded-md"
                >
                  <Button asChild size="lg" variant="secondary" className="group px-6">
                    <Link to="/login">
                      <LogIn size={16} />
                      Login
                      <ArrowRight size={16} className="transition group-hover:translate-x-0.5" />
                    </Link>
                  </Button>
                </motion.div>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-white/25 bg-white/5 px-6 text-white hover:bg-white/10 hover:text-white"
                >
                  <a href="#capabilities">Explore capabilities</a>
                </Button>
              </motion.div>
            </motion.div>
          </motion.div>

          <motion.div
            aria-hidden
            className="pointer-events-none absolute bottom-6 left-1/2 h-10 w-px -translate-x-1/2 bg-gradient-to-b from-white/50 to-transparent"
            animate={reduce ? undefined : { opacity: [0.2, 0.85, 0.2], scaleY: [0.7, 1, 0.7] }}
            transition={{ duration: 2.2, repeat: Infinity }}
          />
        </section>

        {/* CAPABILITY STRIP */}
        <section className="border-b border-border bg-card">
          <div className="mx-auto grid max-w-6xl divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
            {[
              [Package, 'SKU truth', 'HSN, GST, reorder, barcode & QR on every master'],
              [Boxes, 'Available to promise', 'Never a stored guess — computed from ledger state'],
              [Truck, 'Transfer integrity', 'In-transit stock without double counting'],
              [Shield, 'Role-aware ops', 'Nine personas with route & service gates'],
            ].map(([Icon, title, body], i) => (
              <motion.div
                key={title as string}
                initial={reduce ? undefined : { opacity: 0, y: 12 }}
                whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: reduce ? 0 : i * 0.06 }}
                className="flex gap-3 px-5 py-6 sm:px-6 md:px-7"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-secondary/10 text-secondary">
                  <Icon size={18} />
                </span>
                <div>
                  <p className="text-sm font-semibold">{title as string}</p>
                  <p className="mt-1 text-xs leading-relaxed text-secondary-text">{body as string}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* CAPABILITIES */}
        <section id="capabilities" className="scroll-mt-20 relative overflow-hidden bg-[#0B1F3A] px-5 py-20 text-white sm:px-6 md:px-8 md:py-24">
          {!reduce ? (
            <motion.div
              aria-hidden
              className="pointer-events-none absolute -right-20 top-10 h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,rgb(47_107_255/0.32),transparent_70%)]"
              animate={{ opacity: [0.35, 0.8, 0.35], x: [0, -24, 0] }}
              transition={{ duration: 12, repeat: Infinity }}
            />
          ) : null}
          <div className="relative mx-auto max-w-6xl">
            <motion.div initial={reduce ? undefined : { opacity: 0, y: 18 }} whileInView={reduce ? undefined : { opacity: 1, y: 0 }} viewport={{ once: true }}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/50">Inventory capabilities</p>
              <h2 className="mt-3 max-w-2xl font-serif text-4xl leading-tight sm:text-5xl">Built for warehouse operators — not vanity dashboards.</h2>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/65">
                Every module shares one company record: balances, ledger, batches, serials, and GST documents stay consistent from procurement → putaway → pick → invoice.
              </p>
            </motion.div>

            <motion.div
              className="mt-12 grid gap-4 md:grid-cols-3"
              variants={staggerChildren(reduce)}
              initial={reduce ? undefined : 'hidden'}
              whileInView={reduce ? undefined : 'show'}
              viewport={{ once: true, amount: 0.2 }}
            >
              {[
                [Package, 'Catalog & masters', '160+ SKUs with HSN, GST rate, UOM, supplier mapping, reorder points, and label payloads.'],
                [Boxes, 'Stock engine', 'Adjustments, cycle counts, aging, and a ledger that explains every quantity change.'],
                [BarChart3, 'Valuation', 'Weighted average and FIFO from the same receipts and issues.'],
                [ClipboardList, 'Procurement', 'Requisitions, PO approvals, partial receipts, and supplier quality notes.'],
                [Building2, 'Sales & customers', 'Reservations, shipments, returns, and receivables aging from live invoices.'],
                [QrCode, 'Scan workstation', 'Manual + optional camera scan modes for receive, pick, transfer, and adjust.'],
              ].map(([Icon, title, body]) => (
                <motion.article
                  key={title as string}
                  variants={reduce ? undefined : fadeUp}
                  whileHover={reduce ? undefined : { y: -8, scale: 1.015 }}
                  className="group rounded-[20px] border border-white/10 bg-white/[0.06] p-6 backdrop-blur-sm"
                >
                  <div className="grid h-11 w-11 place-items-center rounded-[12px] bg-white/10 transition group-hover:bg-[#2F6BFF]/25">
                    <Icon size={20} className="text-[#9DB7FF]" />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold">{title as string}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/68">{body as string}</p>
                </motion.article>
              ))}
            </motion.div>
          </div>
        </section>

        {/* NETWORK */}
        <section id="network" className="scroll-mt-20 mx-auto max-w-6xl px-5 py-24 md:px-8">
          <div className="grid items-start gap-12 lg:grid-cols-[0.95fr_1.05fr]">
            <motion.div initial={reduce ? undefined : { opacity: 0, x: -18 }} whileInView={reduce ? undefined : { opacity: 1, x: 0 }} viewport={{ once: true }}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Warehouse network</p>
              <h2 className="mt-3 font-serif text-4xl sm:text-5xl">Six Indian DCs. One stock position.</h2>
              <p className="mt-4 text-sm leading-relaxed text-secondary-text">
                Mumbai, Pune, Bengaluru, Delhi NCR, Hyderabad and Chennai ship with receiving docks, pick faces, and capacity. Switch warehouse context and every KPI follows.
              </p>
              <ul className="mt-8 space-y-3">
                {[
                  'Location hierarchy: dock → zone → bin',
                  'In-transit visibility between sites',
                  'Utilization vs capacity per warehouse',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2 text-sm text-secondary-text">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-secondary" />
                    {line}
                  </li>
                ))}
              </ul>
            </motion.div>

            <motion.div
              className="relative overflow-hidden rounded-[24px] border border-border bg-card p-5 shadow-[0_24px_80px_rgb(11_31_58/0.08)]"
              initial={reduce ? undefined : { opacity: 0, y: 24 }}
              whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Site value map</p>
                  <p className="mt-1 text-sm text-secondary-text">On-hand × unit cost by warehouse</p>
                </div>
                <MapPin size={18} className="text-secondary" />
              </div>
              <div className="space-y-3">
                {warehouseBars.map((w, i) => (
                  <motion.div
                    key={w.id}
                    initial={reduce ? undefined : { opacity: 0, x: 12 }}
                    whileInView={reduce ? undefined : { opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: reduce ? 0 : i * 0.05 }}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold">
                        {w.code} · {w.city}
                      </span>
                      <span className="tabular text-muted-foreground">
                        <Money value={w.value} />
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-[#2F6BFF] to-[#5B8CFF]"
                        initial={reduce ? undefined : { width: 0 }}
                        whileInView={reduce ? undefined : { width: `${w.pct}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* FLOW */}
        <section id="flow" className="scroll-mt-20 border-y border-border bg-muted/30 px-5 py-24 md:px-8">
          <div className="mx-auto max-w-6xl">
            <motion.div initial={reduce ? undefined : { opacity: 0, y: 14 }} whileInView={reduce ? undefined : { opacity: 1, y: 0 }} viewport={{ once: true }}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">End-to-end flow</p>
              <h2 className="mt-3 max-w-2xl font-serif text-4xl sm:text-5xl">From requisition to invoice — one ledger.</h2>
              <p className="mt-4 max-w-2xl text-sm text-secondary-text">
                Walk the operating cycle the way a warehouse and finance team would: demand, buy, receive, move, fulfill, bill — with audit entries at each gate.
              </p>
            </motion.div>
            <ol className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {FLOW.map((item, i) => (
                <motion.li
                  key={item.step}
                  initial={reduce ? undefined : { opacity: 0, y: 20 }}
                  whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: reduce ? 0 : i * 0.05 }}
                  whileHover={reduce ? undefined : { y: -5 }}
                  className="relative overflow-hidden sf-surface sf-surface--lg p-5"
                >
                  <span className="mono text-xs font-semibold text-secondary">{item.step}</span>
                  <h3 className="mt-3 text-base font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-secondary-text">{item.body}</p>
                  {!reduce ? (
                    <motion.span
                      aria-hidden
                      className="pointer-events-none absolute -right-4 -top-4 h-20 w-20 rounded-full bg-secondary/10"
                      animate={{ scale: [1, 1.15, 1], opacity: [0.4, 0.7, 0.4] }}
                      transition={{ duration: 4 + i * 0.2, repeat: Infinity }}
                    />
                  ) : null}
                </motion.li>
              ))}
            </ol>
          </div>
        </section>

        {/* ACCESS */}
        <section id="access" className="scroll-mt-20 mx-auto max-w-6xl px-5 py-24 md:px-8">
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
            <motion.div initial={reduce ? undefined : { opacity: 0, y: 14 }} whileInView={reduce ? undefined : { opacity: 1, y: 0 }} viewport={{ once: true }}>
              <div className="grid h-11 w-11 place-items-center rounded-[12px] bg-secondary/10 text-secondary">
                <Shield size={22} />
              </div>
              <h2 className="mt-4 font-serif text-4xl sm:text-5xl">Nine roles. Honest gates.</h2>
              <p className="mt-4 text-sm leading-relaxed text-secondary-text">
                Super Admin through Warehouse Staff — sidebar, routes, and actions respect role permissions. Sign-in uses password plus a verification code.
              </p>
              <div className="mt-8 flex flex-wrap gap-2">
                <Button asChild variant="secondary">
                  <Link to="/login">
                    Login with a role <ArrowRight size={16} />
                  </Link>
                </Button>
              </div>
            </motion.div>
            <motion.div
              className="grid gap-2 sm:grid-cols-2"
              variants={staggerChildren(reduce)}
              initial={reduce ? undefined : 'hidden'}
              whileInView={reduce ? undefined : 'show'}
              viewport={{ once: true }}
            >
              {[
                ['Super Admin', 'Full workspace + reset'],
                ['Warehouse Manager', 'Sites, transfers, counts'],
                ['Inventory Manager', 'Balances & adjustments'],
                ['Procurement', 'PO · GRN · suppliers'],
                ['Sales Manager', 'Orders · shipments'],
                ['Finance', 'Invoices · GST · aging'],
                ['Operations', 'Cross-module oversight'],
                ['Auditor / Staff', 'Read / floor execution'],
              ].map(([role, hint]) => (
                <motion.div
                  key={role}
                  variants={reduce ? undefined : fadeUp}
                  whileHover={reduce ? undefined : { y: -3, scale: 1.015 }}
                  className="sf-surface px-4 py-4"
                >
                  <p className="text-sm font-semibold">{role}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* SCALE */}
        <section className="border-y border-border bg-[#070e18] px-5 py-16 text-white md:px-8">
          <div className="mx-auto grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['160+', 'SKUs with HSN & GST'],
              [String(sites), 'Indian warehouse sites'],
              ['9', 'Roles with live RBAC'],
              ['INR', 'Native money, tax & aging'],
            ].map(([stat, hint], i) => (
              <motion.div
                key={hint}
                initial={reduce ? undefined : { opacity: 0, y: 14 }}
                whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: reduce ? 0 : i * 0.06 }}
                className="rounded-[18px] border border-white/10 bg-white/[0.04] px-5 py-6"
              >
                <p className="font-serif text-4xl tracking-tight">{stat}</p>
                <p className="mt-2 text-sm text-white/60">{hint}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 mx-auto w-full max-w-3xl px-5 py-20 md:px-8">
          <h2 className="font-serif text-4xl">FAQ</h2>
          <div className="mt-6 divide-y divide-border overflow-hidden sf-surface sf-surface--lg">
            {FAQ.map((item, i) => {
              const open = openFaq === i
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left text-sm font-semibold"
                    aria-expanded={open}
                    onClick={() => setOpenFaq(open ? null : i)}
                  >
                    {item.q}
                    <ChevronDown size={16} className={cn('shrink-0 transition', open && 'rotate-180')} />
                  </button>
                  <AnimatePresence initial={false}>
                    {open ? (
                      <motion.p
                        initial={reduce ? undefined : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={reduce ? undefined : { height: 0, opacity: 0 }}
                        className="overflow-hidden px-4 text-sm text-secondary-text"
                      >
                        <span className="block pb-4">{item.a}</span>
                      </motion.p>
                    ) : null}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </section>

        {/* CTA */}
        <section className="px-5 pb-16 md:px-8">
          <motion.div
            initial={reduce ? undefined : { opacity: 0, y: 24, scale: 0.98 }}
            whileInView={reduce ? undefined : { opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true }}
            className="relative mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-6 overflow-hidden rounded-[28px] bg-[#0B1F3A] px-6 py-12 text-white md:px-10"
          >
            {!reduce ? (
              <motion.div
                aria-hidden
                className="pointer-events-none absolute -right-10 -top-10 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgb(47_107_255/0.4),transparent_70%)]"
                animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0.85, 0.5] }}
                transition={{ duration: 7, repeat: Infinity }}
              />
            ) : null}
            <div className="relative">
              <h2 className="font-serif text-4xl">Step onto the warehouse floor.</h2>
              <p className="mt-2 max-w-lg text-sm text-white/70">Sign in with a sample role. Password Demo@123 · OTP 123456. Super Admin manages new users.</p>
            </div>
            <div className="relative flex flex-wrap gap-2">
              <Button asChild variant="secondary" size="lg">
                <Link to="/login">
                  Login <ArrowRight size={16} />
                </Link>
              </Button>
            </div>
          </motion.div>
        </section>
      </main>

      <footer className="border-t border-border px-5 py-12 md:px-8">
        <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-4">
          <div>
            <Logo />
            <p className="mt-3 text-sm text-secondary-text">Intelligent Inventory. Seamless Operations.</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Product</p>
            <ul className="mt-3 space-y-2 text-sm text-secondary-text">
              <li>
                <a href="#capabilities">Capabilities</a>
              </li>
              <li>
                <a href="#network">Warehouse network</a>
              </li>
              <li>
                <Link to="/login">Login</Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Modules</p>
            <ul className="mt-3 space-y-2 text-sm text-secondary-text">
              <li>Inventory · Warehouses</li>
              <li>Procurement · Sales</li>
              <li>Finance · Reports · Audit</li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Legal</p>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              STOCKFLOW Private Limited · GSTIN 27AABCU9603R1ZM · Intelligent Inventory. Seamless Operations.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
