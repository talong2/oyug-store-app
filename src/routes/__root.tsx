import { createRootRoute, Outlet, redirect, useLocation } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { NewOrderSheet } from '@/components/layout/new-order-sheet'
import { syncAll } from '@/sync/services/sync.service'
import { getSession } from '@/services/auth.service'
import React from 'react'

const AUTH_ROUTES = ['/login', '/signup']

function AnimatedOutlet() {
  const location = useLocation()
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.2, ease: 'easeInOut' }}
      >
        <Outlet />
      </motion.div>
    </AnimatePresence>
  )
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

  // Auth pages get clean layout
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

  // App pages get sidebar layout
  return (
    <TooltipProvider>
      <SidebarProvider>
        <AppSidebar />
        <main className="flex flex-1 flex-col p-4">
          <SidebarTrigger />
          <AnimatedOutlet />
          <NewOrderSheet />
        </main>
      </SidebarProvider>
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