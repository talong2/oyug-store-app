"use client"

import { createFileRoute } from '@tanstack/react-router'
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
  ArrowDownLeft,
  Truck,
  Plus,
} from 'lucide-react'
import * as React from "react"
import user from '@/assets/user.jpg'
import sales from '@/assets/sales.png'

export const Route = createFileRoute('/pages/')({
  component: RouteComponent,
})

// ─── Fake Data ───────────────────────────────────────────────────────────────

const kpiData = [
  {
    label: "Today's Sales",
    value: "₱4,820",
    sub: "+12% vs yesterday",
    trend: "up",
    icon: TrendingUp,
  },
  {
    label: "Orders Today",
    value: "23",
    sub: "+3 more than avg",
    trend: "up",
    icon: ShoppingCart,
  },
  {
    label: "Total Sold (kg)",
    value: "341 kg",
    sub: "This week so far",
    trend: "neutral",
    icon: Package,
  },
  {
    label: "Low Stock",
    value: "2 items",
    sub: "Needs reorder",
    trend: "down",
    icon: AlertTriangle,
  },
]

const inventory = [
  { name: "Sinandomeng", type: "Premium white rice", kg: 18, max: 150, status: "low" },
  { name: "NFA Premium", type: "Subsidized rice", kg: 25, max: 150, status: "low" },
  { name: "Dinorado", type: "Aromatic rice", kg: 80, max: 150, status: "mid" },
  { name: "Jasmine", type: "Imported fragrant", kg: 140, max: 150, status: "ok" },
  { name: "Brown Rice", type: "Whole grain", kg: 60, max: 150, status: "ok" },
]

const transactions = [
  {
    type: "sale",
    name: "Maria Santos",
    detail: "Jasmine · 5 kg",
    amount: "+₱325",
    time: "10:42 AM",
  },
  {
    type: "sale",
    name: "Juan dela Cruz",
    detail: "Sinandomeng · 10 kg",
    amount: "+₱680",
    time: "10:15 AM",
  },
  {
    type: "restock",
    name: "Restock — Jasmine",
    detail: "Supplier delivery · 100 kg",
    amount: "+100 kg",
    time: "9:00 AM",
  },
  {
    type: "return",
    name: "Return — NFA Premium",
    detail: "Customer return · 2 kg",
    amount: "−₱90",
    time: "8:30 AM",
  },
  {
    type: "sale",
    name: "Ana Reyes",
    detail: "Brown Rice · 3 kg",
    amount: "+₱210",
    time: "8:10 AM",
  },
]

const weeklySales = [
  { day: "Sun", kg: 38 },
  { day: "Mon", kg: 62 },
  { day: "Tue", kg: 55 },
  { day: "Wed", kg: 80 },
  { day: "Thu", kg: 47 },
  { day: "Fri", kg: 91 },
  { day: "Sat", kg: 68 },
]

const quickActions = [
  { label: "New Order", icon: Plus, color: "", shadow: "shadow-md", bg: "bg-card" },
  { label: "Add Stock", icon: Package, shadow: "shadow-md", bg: "bg-card" },
  { label: "Reports", icon: BarChart2, shadow: "shadow-md", bg: "bg-card" },
  { label: "Settings", icon: Settings, shadow: "shadow-md", bg: "bg-card" },
]

// ─── Sub-components ───────────────────────────────────────────────────────────

function KpiCard({ label, value, sub, icon: Icon }: typeof kpiData[0]) {

  return (
    <div className="bg-card rounded-xl p-3 flex flex-col gap-1 shadow-sm">
      <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
        <Icon className="size-3.5" />
        {label}
      </div>
      <span className={`text-xl font-semibold leading-none`}>
        {value}
      </span>
      <span className='text-[11px] text-muted-foreground'>{sub}</span>
    </div>
  )
}

function StockBar({ pct, status }: { pct: number; status: string }) {
  const color =
    status === "low"
      ? "bg-red-500"
      : status === "mid"
      ? "bg-amber-400"
      : "bg-emerald-500"
  return (
    <div className="h-1.5 w-20 rounded-full bg-muted overflow-hidden mt-1">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  )
}

function TxIcon({ type }: { type: string }) {
  if (type === "sale")
    return (
      <div className="size-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center shrink-0">
        <ArrowUpRight className="size-4 text-emerald-600" />
      </div>
    )
  if (type === "restock")
    return (
      <div className="size-9 rounded-lg bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center shrink-0">
        <Truck className="size-4 text-blue-600" />
      </div>
    )
  return (
    <div className="size-9 rounded-lg bg-red-50 dark:bg-red-950/40 flex items-center justify-center shrink-0">
      <ArrowDownLeft className="size-4 text-red-500" />
    </div>
  )
}

function WeeklyChart() {
  const today = new Date().getDay()
  const max = Math.max(...weeklySales.map((d) => d.kg))
  const MAX_HEIGHT = 72 // px

  return (
    <div className="flex items-end gap-1.5 w-full" style={{ height: `${MAX_HEIGHT + 20}px` }}>
      {weeklySales.map((d, i) => {
        const barHeight = Math.round((d.kg / max) * MAX_HEIGHT)
        const isToday = i === today
        return (
          <div key={d.day} className="flex flex-col items-center gap-1 flex-1">
            <div
              className={`w-full rounded-t-sm transition-all ${isToday ? "bg-accent" : "bg-accent/50 dark:bg-emerald-900"}`}
              style={{ height: `${barHeight}px` }}
            />
            <span className={`text-[10px] ${isToday ? "text-emerald-600 font-semibold" : "text-muted-foreground"}`}>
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

  const startOfWeek = (date: Date) => {
    const d = new Date(date)
    d.setDate(d.getDate() - d.getDay())
    return d
  }

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek(new Date()))
    d.setDate(d.getDate() + i)
    return d
  })

  return (
    <div className="flex flex-col gap-2 pb-8">

      {/* Header */}
      <div className="flex justify-between items-center mt-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground leading-none">
            {greeting()}, User1
          </h1>
          <span className="text-xs text-muted-foreground">{formattedDate}</span>
        </div>
        <Avatar className="h-8 w-8 border-2 border-primary">
          <AvatarImage src={user} alt="User avatar" />
          <AvatarFallback>U1</AvatarFallback>
          <AvatarBadge className="bg-green-600 dark:bg-green-800" />
        </Avatar>
      </div>

      {/* Sales Banner */}
      <Card className="bg-linear-to-r from-green-800 to-primary shadow-sm rounded-xl mt-3">
        <CardContent className="flex justify-between items-center py-3">
          <div>
            <span className="text-primary-foreground text-[17px] font-bold">Sales Report</span>
            <p className="text-muted text-xs mt-1">Track your store's sales performance.</p>
            <Button variant="secondary" className="border font-bold rounded-md text-xs h-6 mt-3 py-4 px-3">
              View Sales
            </Button>
          </div>
          <img src={sales} alt="Sales Report" className="h-18 w-20" />
        </CardContent>
      </Card>

      {/* Week Strip */}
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
      <div className='mt-4'>
        <h4 className="text-[15px] font-semibold text-secondary-foreground mb-3">Quick Actions</h4>
        <div className="grid grid-cols-4 gap-3">
          {quickActions.map(({ label, icon: Icon, bg }) => (
            <div key={label} className="flex flex-col items-center gap-1.5">
              <button className={`${bg} w-full h-16 rounded-xl flex items-center justify-center transition-colors shadow-sm`}>
                <Icon className={`size-5`} />
              </button>
              <p className="text-xs text-center text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className='mt-4'>
        <h4 className="text-[15px] font-semibold text-secondary-foreground mb-3">Overview</h4>
        <div className="grid grid-cols-2 gap-2.5">
          {kpiData.map((kpi) => (
            <KpiCard key={kpi.label} {...kpi} />
          ))}
        </div>
      </div>

      {/* Low Stock Alert */}
      <div className="flex items-start gap-2.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-3">
        <AlertTriangle className="size-4 text-amber-600 mt-0.5 shrink-0" />
        <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
          <span className="font-semibold">Sinandomeng</span> and{" "}
          <span className="font-semibold">NFA Premium</span> are running low. Reorder soon to avoid stockout.
        </p>
      </div>

      {/* Weekly Chart */}
      <div className='mt-3'>
        <h4 className="text-[15px] font-semibold text-secondary-foreground mb-3">Weekly Sales (kg)</h4>
        <Card className="rounded-xl p-4">
          <CardContent className="p-0">
            <WeeklyChart />
          </CardContent>
        </Card>
      </div>

      {/* Inventory */}
      <div className='mt-4'>
        <h4 className="text-[15px] font-semibold text-secondary-foreground mb-3">Inventory Status</h4>
        <Card className="rounded-xl divide-y divide-border">
          {inventory.map((item) => {
            const pct = Math.round((item.kg / item.max) * 100)
            return (
              <div key={item.name} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-foreground">{item.name}</p>
                  <p className="text-xs text-muted-foreground">{item.type}</p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-semibold ${item.status === "low" ? "text-red-500" : "text-foreground"}`}>
                    {item.kg} kg
                  </p>
                  <StockBar pct={pct} status={item.status} />
                </div>
              </div>
            )
          })}
        </Card>
      </div>

      {/* Recent Transactions */}
      <div className='mt-4'>
        <h4 className="text-[15px] font-semibold text-secondary-foreground mb-3">Recent Transactions</h4>
        <Card className="rounded-xl divide-y divide-border">
          {transactions.map((tx, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3">
              <TxIcon type={tx.type} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{tx.name}</p>
                <p className="text-xs text-muted-foreground">{tx.detail}</p>
              </div>
              <div className="text-right shrink-0">
                <p className={`text-sm font-semibold ${
                  tx.type === "sale"
                    ? "text-emerald-600"
                    : tx.type === "return"
                    ? "text-red-500"
                    : "text-blue-600"
                }`}>
                  {tx.amount}
                </p>
                <p className="text-[11px] text-muted-foreground">{tx.time}</p>
              </div>
            </div>
          ))}
        </Card>
      </div>

    </div>
  )
}