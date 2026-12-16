import { useCallback, useEffect, useRef, useState } from 'react'

type DetectorLike = { detect: (source: ImageBitmapSource) => Promise<{ rawValue: string }[]> }

function hasBarcodeDetector() {
  return typeof window !== 'undefined' && 'BarcodeDetector' in window
}

/**
 * Optional camera barcode scanning. Returns unsupported when BarcodeDetector
 * or getUserMedia is missing; callers must keep manual input as the primary path.
 */
export function useOptionalCameraScan(onCode: (code: string) => void) {
  const [supported, setSupported] = useState(false)
  const [active, setActive] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<number | null>(null)
  const onCodeRef = useRef(onCode)
  onCodeRef.current = onCode

  useEffect(() => {
    setSupported(hasBarcodeDetector() && !!navigator.mediaDevices?.getUserMedia)
  }, [])

  const stop = useCallback(() => {
    if (timerRef.current != null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setActive(false)
  }, [])

  const start = useCallback(async () => {
    setError(null)
    if (!hasBarcodeDetector() || !navigator.mediaDevices?.getUserMedia) {
      setError('Camera barcode scanning is not available in this browser.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      })
      streamRef.current = stream
      setActive(true)
      await new Promise((r) => requestAnimationFrame(() => r(null)))
      const video = videoRef.current
      if (!video) {
        stop()
        return
      }
      video.srcObject = stream
      await video.play()
      // @ts-expect-error BarcodeDetector is experimental
      const detector = new window.BarcodeDetector({ formats: ['qr_code', 'ean_13', 'code_128', 'code_39'] }) as DetectorLike
      timerRef.current = window.setInterval(async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) return
        try {
          const codes = await detector.detect(videoRef.current)
          const value = codes[0]?.rawValue?.trim()
          if (value) {
            onCodeRef.current(value)
            stop()
          }
        } catch {
          /* ignore frame errors */
        }
      }, 600)
    } catch {
      setError('Camera permission denied or unavailable. Use manual entry.')
      stop()
    }
  }, [stop])

  useEffect(() => () => stop(), [stop])

  return { supported, active, error, videoRef, start, stop }
}
