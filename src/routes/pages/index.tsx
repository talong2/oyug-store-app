"use client"

import { createFileRoute, Link } from '@tanstack/react-router'
import { Avatar, AvatarFallback, AvatarImage, AvatarBadge } from '@/components/ui/avatar'
import { Card, CardContent } from "@/components/ui/card"
import { Button } from '@/components/ui/button'
import {
  Package,
  BarChart2,
  ShoppingCart,
  Settings,
  AlertTriangle,
  TrendingUp,
  ArrowUpRight,
  Truck,
  Plus,
} from 'lucide-react'
import * as React from "react"
import user from '@/assets/user.jpg'
import sales from '@/assets/sales.png'
import { useDashboard } from "@/hooks/use-dashboard"
import { useNewOrder } from '@/context/new-order-context'
import { getCachedSession } from "@/services/auth.service"
import { formatCurrency } from "@/lib/format"

export const Route = createFileRoute('/pages/')({
  component: RouteComponent,
})

// ─── Sub-components ───────────────────────────────────────────────────────────

function KpiCard({
  label,
  value,
  sub,
  icon: Icon,
}: {
  label: string
  value: string
  sub: string
  icon: React.ElementType
}) {
  return (
    <div className="bg-card rounded-xl p-3 flex flex-col gap-1 shadow-sm">
      <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
        <Icon className="size-3.5" />
        {label}
      </div>
      <span className="text-xl font-semibold leading-none">{value}</span>
      <span className="text-[11px] text-muted-foreground">{sub}</span>
    </div>
  )
}

function TxIcon({ type }: { type: "sale" | "restock" }) {
  if (type === "sale")
    return (
      <div className="size-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center shrink-0">
        <ArrowUpRight className="size-4 text-emerald-600" />
      </div>
    )
  return (
    <div className="size-9 rounded-lg bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center shrink-0">
      <Truck className="size-4 text-blue-600" />
    </div>
  )
}

function WeeklyChart({ data }: { data: { day: string; kg: number }[] }) {
  const today = new Date().getDay()
  const max = Math.max(1, ...data.map((d) => d.kg))
  const MAX_HEIGHT = 72

  return (
    <div className="flex items-end gap-1.5 w-full" style={{ height: `${MAX_HEIGHT + 20}px` }}>
      {data.map((d, i) => {
        const barHeight = Math.round((d.kg / max) * MAX_HEIGHT)
        const isToday = i === today
        return (
          <div key={d.day} className="flex flex-col items-center gap-1 flex-1">
            <div
              className={`w-full rounded-t-sm transition-all ${
                isToday ? "bg-accent" : "bg-accent/50 dark:bg-emerald-900"
              }`}
              style={{ height: `${Math.max(barHeight, 2)}px` }}
            />
            <span
              className={`text-[10px] ${
                isToday ? "text-emerald-600 font-semibold" : "text-muted-foreground"
              }`}
            >
              {d.day}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

function RouteComponent() {
  const {
    todaysSalesTotal,
    ordersToday,
    totalSoldKgThisWeek,
    lowStockCount,
    lowStockItems,
    weeklySales,
    recentTransactions,
    isLoading,
  } = useDashboard()

  const { setOpen: setNewOrderOpen } = useNewOrder()
  const session = getCachedSession()

  const now = new Date()

  const greeting = () => {
    const h = now.getHours()
    if (h < 12) return "Morning"
    if (h < 18) return "Afternoon"
    return "Evening"
  }

  const formattedDate = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  })

  const [selected, setSelected] = React.useState<Date>(new Date())

  const startOfWeekDate = (date: Date) => {
    const d = new Date(date)
    d.setDate(d.getDate() - d.getDay())
    return d
  }

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeekDate(new Date()))
    d.setDate(d.getDate() + i)
    return d
  })

  const displayName = session?.fullName?.split(" ")[0] ?? "there"

  const kpiData = [
    {
      label: "Today's Sales",
      value: formatCurrency(todaysSalesTotal),
      sub: "So far today",
      icon: TrendingUp,
    },
    {
      label: "Orders Today",
      value: String(ordersToday),
      sub: "Sales recorded today",
      icon: ShoppingCart,
    },
    {
      label: "Total Sold (kg)",
      value: `${totalSoldKgThisWeek.toLocaleString()} kg`,
      sub: "This week so far",
      icon: Package,
    },
    {
      label: "Low Stock",
      value: `${lowStockCount} item${lowStockCount !== 1 ? "s" : ""}`,
      sub: lowStockCount > 0 ? "Needs reorder" : "All good",
      icon: AlertTriangle,
    },
  ]

  const quickActions = [
    { label: "New Order", icon: Plus, onClick: () => setNewOrderOpen(true) },
    { label: "Add Stock", icon: Package, to: "/pages/products/inventory/inventory" },
    { label: "Reports", icon: BarChart2, to: "/pages/reports" },
    { label: "Settings", icon: Settings, to: undefined },
  ]

  function formatTxTime(d: Date) {
    return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
  }

  return (
    <div className="flex flex-col gap-2 pb-8">
      {/* Header */}
      <div className="flex justify-between items-center mt-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground leading-none">
            {greeting()}, {displayName}
          </h1>
          <span className="text-xs text-muted-foreground">{formattedDate}</span>
        </div>
        <Avatar className="h-8 w-8 border-2 border-primary">
          <AvatarImage src={user} alt="User avatar" />
          <AvatarFallback>{displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
          <AvatarBadge className="bg-green-600 dark:bg-green-800" />
        </Avatar>
      </div>

      {/* Sales Banner */}
      <Card className="bg-linear-to-r from-green-800 to-primary shadow-sm rounded-xl mt-3">
        <CardContent className="flex justify-between items-center py-3">
          <div>
            <span className="text-primary-foreground text-[17px] font-bold">Sales Report</span>
            <p className="text-muted text-xs mt-1">Track your store's sales performance.</p>
            <Link to="/pages/reports">
              <Button variant="secondary" className="border font-bold rounded-md text-xs h-6 mt-3 py-4 px-3">
                View Sales
              </Button>
            </Link>
          </div>
          <img src={sales} alt="Sales Report" className="h-18 w-20" />
        </CardContent>
      </Card>

      {/* Week Strip — visual calendar only */}
      <div className="flex justify-between bg-card p-1 rounded-xl shadow-sm">
        {weekDays.map((day) => {
          const isSelected = day.toDateString() === selected.toDateString()
          const isToday = day.toDateString() === new Date().toDateString()
          return (
            <button
              key={day.toISOString()}
              onClick={() => setSelected(day)}
              className="flex flex-col items-center gap-1 p-1 w-10"
            >
              <span className={`text-xs ${isToday && !isSelected ? "text-primary font-bold" : "text-muted-foreground"}`}>
                {day.toLocaleDateString("en-US", { weekday: "short" })}
              </span>
              <span
                className={`text-sm font-medium h-8 w-8 flex items-center justify-center rounded-full transition-colors
                  ${isSelected ? "bg-primary text-primary-foreground" : ""}
                  ${isToday && !isSelected ? "text-primary font-bold" : ""}
                  hover:bg-muted`}
              >
                {day.getDate()}
              </span>
            </button>
          )
        })}
      </div>

      {/* Quick Actions */}
      <div className="mt-4">
        <h4 className="text-[15px] font-semibold text-secondary-foreground mb-3">Quick Actions</h4>
        <div className="grid grid-cols-4 gap-3">
          {quickActions.map(({ label, icon: Icon, onClick, to }) => {
            const content = (
              <>
                <button
                  onClick={onClick}
                  disabled={!onClick && !to}
                  className="bg-card w-full h-16 rounded-xl flex items-center justify-center transition-colors shadow-sm disabled:opacity-50"
                >
                  <Icon className="size-5" />
                </button>
                <p className="text-xs text-center text-muted-foreground">{label}</p>
              </>
            )
            return (
              <div key={label} className="flex flex-col items-center gap-1.5">
                {to ? <Link to={to} className="w-full contents">{content}</Link> : content}
              </div>
            )
          })}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mt-4">
        <h4 className="text-[15px] font-semibold text-secondary-foreground mb-3">Overview</h4>
        <div className="grid grid-cols-2 gap-2.5">
          {kpiData.map((kpi) => (
            <KpiCard key={kpi.label} {...kpi} />
          ))}
        </div>
      </div>

      {/* Low Stock Alert */}
      {lowStockCount > 0 && (
        <div className="flex items-start gap-2.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-3">
          <AlertTriangle className="size-4 text-amber-600 mt-0.5 shrink-0" />
          <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
            <span className="font-semibold">{lowStockItems.join(", ")}</span>{" "}
            {lowStockItems.length === 1 ? "is" : "are"} running low. Reorder soon to avoid stockout.
          </p>
        </div>
      )}

      {/* Weekly Chart */}
      <div className="mt-3">
        <h4 className="text-[15px] font-semibold text-secondary-foreground mb-3">Weekly Sales (kg)</h4>
        <Card className="rounded-xl p-4">
          <CardContent className="p-0">
            <WeeklyChart data={weeklySales} />
          </CardContent>
        </Card>
      </div>

      {/* Recent Transactions */}
      <div className="mt-4">
        <h4 className="text-[15px] font-semibold text-secondary-foreground mb-3">Recent Transactions</h4>
        {isLoading ? (
          <p className="text-sm text-muted-foreground text-center py-8">Loading…</p>
        ) : recentTransactions.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            No transactions yet.
          </p>
        ) : (
          <Card className="rounded-xl divide-y divide-border">
            {recentTransactions.map((tx) => (
              <Link key={tx.id} to={tx.linkTo} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/40 transition-colors">
                <TxIcon type={tx.type} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{tx.title}</p>
                  <p className="text-xs text-muted-foreground">{tx.detail}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className={`text-sm font-semibold ${tx.type === "sale" ? "text-emerald-600" : "text-blue-600"}`}>
                    {tx.amount}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{formatTxTime(tx.createdAt)}</p>
                </div>
              </Link>
            ))}
          </Card>
        )}
      </div>
    </div>
  )
}