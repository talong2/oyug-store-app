import * as React from "react"
import { useLiveQuery } from "dexie-react-hooks"
import { db } from "@/db/db"

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RecentTransaction {
  id: string // prefixed, e.g. "sale-12" or "restock-7", for a stable React key
  type: "sale" | "restock"
  title: string
  detail: string
  amount: string // pre-formatted display string, e.g. "+₱680" or "+50 sacks"
  createdAt: Date
  linkTo: string // route to navigate to on click
}

export interface WeeklyPoint {
  day: string // "Sun".."Sat"
  kg: number
}

export interface DashboardData {
  todaysSalesTotal: number
  ordersToday: number
  totalSoldKgThisWeek: number
  lowStockCount: number
  lowStockItems: string[]
  weeklySales: WeeklyPoint[]
  recentTransactions: RecentTransaction[]
  isLoading: boolean
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function startOfDay(d: Date) {
  const copy = new Date(d)
  copy.setHours(0, 0, 0, 0)
  return copy
}

function startOfWeek(d: Date) {
  const copy = startOfDay(d)
  copy.setDate(copy.getDate() - copy.getDay()) // Sunday as start
  return copy
}

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useDashboard(): DashboardData {
  const sales = useLiveQuery(() => db.sales.toArray(), [])
  const variants = useLiveQuery(() => db.rice_type_variants.toArray(), [])
  const riceTypes = useLiveQuery(() => db.rice_types.toArray(), [])
  const batches = useLiveQuery(() => db.inventory_batches.toArray(), [])
  const purchaseOrders = useLiveQuery(() => db.purchase_orders.toArray(), [])

  const isLoading =
    sales === undefined ||
    variants === undefined ||
    riceTypes === undefined ||
    batches === undefined ||
    purchaseOrders === undefined

  return React.useMemo<DashboardData>(() => {
    if (isLoading) {
      return {
        todaysSalesTotal: 0,
        ordersToday: 0,
        totalSoldKgThisWeek: 0,
        lowStockCount: 0,
        lowStockItems: [],
        weeklySales: DAY_LABELS.map((day) => ({ day, kg: 0 })),
        recentTransactions: [],
        isLoading: true,
      }
    }

    const now = new Date()
    const todayStart = startOfDay(now)
    const weekStart = startOfWeek(now)

    const variantById = new Map(variants!.map((v) => [v.id!, v]))
    const riceTypeById = new Map(riceTypes!.map((rt) => [rt.id!, rt]))
    const poById = new Map(purchaseOrders!.map((po) => [po.id!, po]))

    // ─── Today's Sales + Orders Today ──────────────────────────────────────
    const salesToday = sales!.filter((s) => s.created_at && s.created_at >= todayStart)
    const todaysSalesTotal = salesToday.reduce((sum, s) => sum + s.total, 0)
    const ordersToday = salesToday.length

    // ─── Total Sold (kg) this week ──────────────────────────────────────────
    const salesThisWeek = sales!.filter((s) => s.created_at && s.created_at >= weekStart)
    const totalSoldKgThisWeek = salesThisWeek.reduce((sum, s) => {
      const variant = variantById.get(s.rice_type_variant_id)
      if (!variant) return sum
      const kgPerUnit = variant.weight_kg === 1 ? 1 : variant.weight_kg
      return sum + s.quantity * kgPerUnit
    }, 0)

    // ─── Weekly chart (Sun–Sat, kg per day) ─────────────────────────────────
    const weeklySales: WeeklyPoint[] = DAY_LABELS.map((day, i) => {
      const dayStart = new Date(weekStart)
      dayStart.setDate(weekStart.getDate() + i)
      const dayEnd = new Date(dayStart)
      dayEnd.setDate(dayStart.getDate() + 1)

      const kg = sales!
        .filter((s) => s.created_at && s.created_at >= dayStart && s.created_at < dayEnd)
        .reduce((sum, s) => {
          const variant = variantById.get(s.rice_type_variant_id)
          if (!variant) return sum
          const kgPerUnit = variant.weight_kg === 1 ? 1 : variant.weight_kg
          return sum + s.quantity * kgPerUnit
        }, 0)

      return { day, kg }
    })

    // ─── Low stock ───────────────────────────────────────────────────────────
    // Mirrors computeStockSummary's thresholds from use-inventory.ts
    const stockByRiceType = new Map<number, number>()
    for (const batch of batches!) {
      if (batch.status === 2) continue
      const po = poById.get(batch.purchase_order_id)
      const sackKg = po?.sack_kg ?? 0
      const sealed = batch.sacks_remaining - batch.open_sacks_count
      const kg = sealed * sackKg + (batch.open_kg_remaining ?? 0)
      stockByRiceType.set(batch.rice_type_id, (stockByRiceType.get(batch.rice_type_id) ?? 0) + kg)
    }

    const lowStockItems = riceTypes!
      .filter((rt) => {
        const kg = stockByRiceType.get(rt.id!) ?? 0
        return kg < 25 // matches "low"/"empty" threshold in computeStockSummary
      })
      .map((rt) => rt.name)
    const lowStockCount = lowStockItems.length

    // ─── Recent transactions (sales + restocks, merged, most recent 10) ────
    const saleTx: RecentTransaction[] = sales!
      .filter((s) => s.created_at)
      .map((s) => {
        const variant = variantById.get(s.rice_type_variant_id)
        const riceType = variant ? riceTypeById.get(variant.rice_type_id) : undefined
        return {
          id: `sale-${s.id}`,
          type: "sale" as const,
          title: s.customer_name || "Walk-in customer",
          detail: `${riceType?.name ?? "Unknown"} · ${s.quantity} ${
            variant?.weight_kg === 1 ? "kg" : "pack(s)"
          }`,
          amount: `+₱${s.total.toLocaleString()}`,
          createdAt: s.created_at!,
          linkTo: "/pages/sales",
        }
      })

    const restockTx: RecentTransaction[] = purchaseOrders!
      .filter((po) => po.created_at)
      .map((po) => {
        const riceType = riceTypeById.get(po.rice_type_id)
        return {
          id: `restock-${po.id}`,
          type: "restock" as const,
          title: `Restock — ${riceType?.name ?? "Unknown"}`,
          detail: `${po.sack_quan} × ${po.sack_kg}kg sacks`,
          amount: `+${po.sack_quan} sacks`,
          createdAt: po.created_at!,
          linkTo: "/pages/products/inventory/inventory",
        }
      })

    const recentTransactions = [...saleTx, ...restockTx]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 10)

    return {
      todaysSalesTotal,
      ordersToday,
      totalSoldKgThisWeek,
      lowStockCount,
      lowStockItems,
      weeklySales,
      recentTransactions,
      isLoading: false,
    }
  }, [sales, variants, riceTypes, batches, purchaseOrders, isLoading])
}