import * as React from "react"
import { useLiveQuery } from "dexie-react-hooks"
import { db } from "@/db/db"
import type { RiceType, RiceTypeVariant, InventoryBatch, Supplier } from "@/db/db"

export { formatKg } from "@/lib/format"

// ─── Types ────────────────────────────────────────────────────────────────────

export interface StockSummary {
  sealedSacks: { weight: number; count: number }[]
  openedSacks: { weight: number; kgRemaining: number }[]
  totalKg: number
  status: "ok" | "low" | "empty"
}

export interface BatchWithWeight extends InventoryBatch {
  sack_kg: number
}

// ─── Helpers (pure, exported so components can use them) ──────────────────────

export function computeStockSummary(batches: BatchWithWeight[]): StockSummary {
  const active = batches.filter((b) => b.status !== 2)

  const sealedMap: Record<number, number> = {}
  const openedList: { weight: number; kgRemaining: number }[] = []
  let totalKg = 0

  for (const batch of active) {
    const weight = batch.sack_kg
    const sealedCount = batch.sacks_remaining - batch.open_sacks_count
    const openedCount = batch.open_sacks_count

    if (sealedCount > 0) {
      sealedMap[weight] = (sealedMap[weight] ?? 0) + sealedCount
      totalKg += sealedCount * weight
    }

    if (openedCount > 0) {
      const kgRem = batch.open_kg_remaining ?? 0
      openedList.push({ weight, kgRemaining: kgRem })
      totalKg += kgRem
    }
  }

  const sealedSacks = Object.entries(sealedMap).map(([w, c]) => ({
    weight: Number(w),
    count: c,
  }))

  const status: "ok" | "low" | "empty" =
    totalKg === 0 ? "empty" : totalKg < 25 ? "low" : "ok"

  return { sealedSacks, openedSacks: openedList, totalKg, status }
}

export function isSpecialRice(variants: RiceTypeVariant[]): boolean {
  return variants.some((v) => v.weight_kg === 5 || v.weight_kg === 10)
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export interface UseInventoryResult {
  combined: RiceTypeWithInventory[]
  regularRice: RiceTypeWithInventory[]
  specialRice: RiceTypeWithInventory[]
  suppliers: Supplier[]
  lowStockCount: number
  lowStockItems: string[]
  isLoading: boolean
}

export interface RiceTypeWithInventory extends RiceType {
  batches: BatchWithWeight[]
  variants: RiceTypeVariant[]
}

export function useInventory(): UseInventoryResult {
  const riceTypes      = useLiveQuery(() => db.rice_types.toArray(), [])
  const variants        = useLiveQuery(() => db.rice_type_variants.toArray(), [])
  const batches         = useLiveQuery(() => db.inventory_batches.toArray(), [])
  const purchaseOrders  = useLiveQuery(() => db.purchase_orders.toArray(), [])
  const suppliers       = useLiveQuery(() => db.suppliers.toArray(), []) ?? []

  const combined = React.useMemo<RiceTypeWithInventory[]>(() => {
    if (!riceTypes || !variants || !batches || !purchaseOrders) return []
    const poById = new Map(purchaseOrders.map((po) => [po.id!, po]))
    return riceTypes.map((rt) => ({
      ...rt,
      variants: variants.filter((v) => v.rice_type_id === rt.id),
      batches: batches
        .filter((b) => b.rice_type_id === rt.id)
        .map((b) => ({ ...b, sack_kg: poById.get(b.purchase_order_id)?.sack_kg ?? 0 })),
    }))
  }, [riceTypes, variants, batches, purchaseOrders])

  const regularRice = combined.filter((rt) => !isSpecialRice(rt.variants))
  const specialRice = combined.filter((rt) => isSpecialRice(rt.variants))

  const lowStockRiceTypes = combined.filter((rt) => {
    const s = computeStockSummary(rt.batches)
    return s.status === "low" || s.status === "empty"
  })
  const lowStockCount = lowStockRiceTypes.length
  const lowStockItems = lowStockRiceTypes.map((rt) => rt.name)

  const isLoading =
    riceTypes === undefined || variants === undefined || batches === undefined || purchaseOrders === undefined

  return { combined, regularRice, specialRice, suppliers, lowStockCount, lowStockItems, isLoading }
}