export function SimulationBanner({ className }: { className?: string }) {
  return (
    <aside
      role="note"
      className={
        className ??
        'mb-4 rounded-[12px] border border-amber-500/35 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:bg-amber-950/30 dark:text-amber-100'
      }
    >
      <p className="font-medium">Valuation methods</p>
      <p className="mt-1 text-secondary-text dark:text-amber-100/80">
        FIFO and weighted-average values are calculated from your ledger and balances. Choose a method to compare on-hand
        cost — switch anytime without changing posted documents.
      </p>
    </aside>
  )
}
