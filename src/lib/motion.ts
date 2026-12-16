import type { Transition, Variants } from 'framer-motion'

export const easeOut: Transition = { duration: 0.22, ease: 'easeOut' }

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: easeOut },
}

export const pageFade: Variants = {
  hidden: { opacity: 0, y: 6 },
  show: { opacity: 1, y: 0, transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, y: -4, transition: { duration: 0.14 } },
}

export const staggerChildren = (reduce: boolean | null) =>
  reduce
    ? undefined
    : {
        show: { transition: { staggerChildren: 0.06 } },
      }

export function motionSafe(reduce: boolean | null, animate: object) {
  return reduce ? undefined : animate
}
