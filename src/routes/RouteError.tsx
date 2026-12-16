import { isRouteErrorResponse, useNavigate, useRouteError } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/common/chrome'

export function RouteError() {
  const error = useRouteError()
  const navigate = useNavigate()
  const message = isRouteErrorResponse(error)
    ? `${error.status} · ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Something went wrong while loading this screen.'

  const staleChunk =
    typeof message === 'string' &&
    (message.includes('Failed to fetch dynamically imported module') || message.includes('Importing a module script failed'))

  return (
    <div className="grid min-h-screen place-items-center bg-[#070e18] px-6 text-white">
      <div className="w-full max-w-md rounded-[20px] border border-white/10 bg-white/[0.04] p-8 shadow-[0_40px_100px_rgb(0_0_0/0.45)] backdrop-blur">
        <Logo inverse />
        <h1 className="mt-6 font-serif text-3xl tracking-tight">Couldn’t open this page</h1>
        <p className="mt-3 text-sm leading-relaxed text-white/65">
          {staleChunk
            ? 'The app was refreshed while you were browsing. Reload once to pick up the latest modules.'
            : message}
        </p>
        <div className="mt-8 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              sessionStorage.removeItem('sf-lazy-reload')
              window.location.reload()
            }}
          >
            Reload app
          </Button>
          <Button type="button" variant="outline" className="border-white/20 bg-transparent text-white hover:bg-white/10" onClick={() => navigate('/app')}>
            Back to overview
          </Button>
        </div>
      </div>
    </div>
  )
}
