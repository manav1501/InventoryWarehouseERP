import '@fontsource/dm-sans/400.css'
import '@fontsource/dm-sans/500.css'
import '@fontsource/dm-sans/600.css'
import '@fontsource/dm-sans/700.css'
import '@fontsource/source-serif-4/500.css'
import '@fontsource/source-serif-4/600.css'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import { MotionConfig } from 'framer-motion'
import { RouterProvider } from 'react-router-dom'
import { ThemeProvider } from '@/app/ThemeProvider'
import { AppToaster } from '@/components/feedback/AppToaster'
import { TipProvider } from '@/components/ui/overlay'
import { router } from '@/routes/router'
import '@/styles/globals.css'

export function App() {
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <TipProvider delayDuration={250}>
          <AppToaster />
          <RouterProvider router={router} />
        </TipProvider>
      </MotionConfig>
    </ThemeProvider>
  )
}
