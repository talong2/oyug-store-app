import { createRootRoute, Outlet, redirect, useLocation } from '@tanstack/react-router'
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { NewOrderSheet } from '@/components/layout/new-order-sheet'
import { NewOrderProvider } from '@/context/new-order-context'
import { syncAll } from '@/sync/services/sync.service'
import { getSession } from '@/services/auth.service'
import React from 'react'

const AUTH_ROUTES = ['/login', '/signup']

function AnimatedOutlet() {
  return <Outlet />
}

function RootComponent() {
  const location = useLocation()
  const isAuthRoute = AUTH_ROUTES.includes(location.pathname)
  const hasSynced = React.useRef(false)

  React.useEffect(() => {
    if (!isAuthRoute && !hasSynced.current) {
      hasSynced.current = true
      syncAll()
    }
  }, [isAuthRoute])

  // Sync when the user comes back to the app/tab, so changes made on another
  // device show up without a manual refresh. Throttled to avoid spamming.
  React.useEffect(() => {
    if (isAuthRoute) return

    const MIN_GAP_MS = 30_000
    let lastRun = Date.now() // the startup sync above counts as the first run

    const syncIfStale = () => {
      if (document.visibilityState !== 'visible' || !navigator.onLine) return
      if (Date.now() - lastRun < MIN_GAP_MS) return
      lastRun = Date.now()
      syncAll()
    }

    document.addEventListener('visibilitychange', syncIfStale)
    window.addEventListener('focus', syncIfStale)
    return () => {
      document.removeEventListener('visibilitychange', syncIfStale)
      window.removeEventListener('focus', syncIfStale)
    }
  }, [isAuthRoute])

  React.useEffect(() => {
    const handleOnline = () => syncAll()
    window.addEventListener('online', handleOnline)
    return () => window.removeEventListener('online', handleOnline)
  }, [])

  if (isAuthRoute) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold">🌾 OYUG Rice Store</h1>
          </div>
          <AnimatedOutlet />
        </div>
      </div>
    )
  }

  return (
    <TooltipProvider>
      <NewOrderProvider>
        <SidebarProvider>
          <AppSidebar />
          <main className="flex flex-1 flex-col p-4">
            <SidebarTrigger />
            <AnimatedOutlet />
            <NewOrderSheet />
          </main>
        </SidebarProvider>
      </NewOrderProvider>
    </TooltipProvider>
  )
}

export const Route = createRootRoute({
  beforeLoad: async ({ location }) => {
    const session = await getSession()
    const isAuthRoute = AUTH_ROUTES.includes(location.pathname)

    if (!session && !isAuthRoute) {
      throw redirect({ to: '/login' })
    }
    if (session && isAuthRoute) {
      throw redirect({ to: '/' })
    }
  },
  component: RootComponent,
})