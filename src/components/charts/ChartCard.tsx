import { motion, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/primitives'
import { fadeUp } from '@/lib/motion'

export function ChartCard({ title, children, empty }: { title: string; children: ReactNode; empty?: boolean }) {
  const reduce = useReducedMotion()
  return (
    <motion.div variants={reduce ? undefined : fadeUp} initial={reduce ? undefined : 'hidden'} whileInView={reduce ? undefined : 'show'} viewport={{ once: true, amount: 0.25 }}>
      <Card className="sf-surface--lg">
        <CardHeader className="flex items-center justify-between gap-3">
          <div>
            <h2 className="sf-section-title">{title}</h2>
            <p className="sf-section-hint">Responds to warehouse and date filters</p>
          </div>
        </CardHeader>
        <CardContent>
          {empty ? <p className="py-12 text-center text-sm text-muted-foreground">No series for the current filters.</p> : children}
        </CardContent>
      </Card>
    </motion.div>
  )
}
