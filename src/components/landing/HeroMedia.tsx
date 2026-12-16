import { Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/cn'

const HERO_SRC = '/media/hero-warehouse.mp4'

/** Full-bleed cinematic warehouse film — royalty-free Pexels stock (local copy). */
export function HeroBackgroundVideo({ className }: { className?: string }) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (reduce) {
      el.pause()
      el.removeAttribute('autoplay')
      return
    }
    el.muted = true
    const play = el.play()
    if (play && typeof play.catch === 'function') play.catch(() => undefined)
  }, [reduce])

  return (
    <video
      ref={ref}
      className={cn('absolute inset-0 h-full w-full object-cover', className)}
      src={HERO_SRC}
      muted
      loop
      playsInline
      autoPlay={!reduce}
      preload="metadata"
      aria-hidden
    />
  )
}

/** Framed product-film player for the showcase section */
export function ProductFilmPlayer({ className }: { className?: string }) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(!reduce)
  const [muted, setMuted] = useState(true)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (reduce) {
      el.pause()
      setPlaying(false)
      return
    }
    el.muted = muted
    if (playing) {
      const p = el.play()
      if (p && typeof p.catch === 'function') p.catch(() => setPlaying(false))
    } else {
      el.pause()
    }
  }, [playing, muted, reduce])

  return (
    <div className={cn('relative overflow-hidden rounded-[20px] border border-white/15 bg-[#070e18] shadow-[0_40px_100px_rgb(0_0_0/0.45)]', className)}>
      <div className="flex items-center gap-2 border-b border-white/10 bg-white/5 px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" aria-hidden />
        <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" aria-hidden />
        <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" aria-hidden />
        <span className="ml-3 truncate text-[11px] text-white/45">stockflow · warehouse operations film</span>
      </div>
      <div className="relative aspect-[16/9] bg-black">
        <video
          ref={ref}
          className="h-full w-full object-cover"
          src={HERO_SRC}
          muted={muted}
          loop
          playsInline
          preload="metadata"
          poster=""
          aria-label="Warehouse operations highlight film"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070e18]/70 via-transparent to-transparent" />
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className="pointer-events-auto grid h-9 w-9 place-items-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25"
              aria-label={playing ? 'Pause film' : 'Play film'}
              onClick={() => setPlaying((v) => !v)}
            >
              {playing ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
            </button>
            <button
              type="button"
              className="pointer-events-auto grid h-9 w-9 place-items-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25"
              aria-label={muted ? 'Unmute film' : 'Mute film'}
              onClick={() => setMuted((v) => !v)}
            >
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
          </div>
          <p className="rounded-full bg-black/40 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/80 backdrop-blur">
            Illustrative footage · Pexels
          </p>
        </div>
      </div>
    </div>
  )
}
