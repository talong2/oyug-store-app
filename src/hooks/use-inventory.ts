import * as React from "react"
import { useLiveQuery } from "dexie-react-hooks"
import { db } from "@/db/db"
import type { RiceType, RiceTypeVariant, InventoryBatch, Supplier } from "@/db/db"

// ─── Types ────────────────────────────────────────────────────────────────────

export interface StockSummary {
  sealedSacks: { weight: number; count: number }[]
  openedSacks: { weight: number; kgRemaining: number }[]
  totalKg: number
  status: "ok" | "low" | "empty"
}

export interface RiceTypeWithInventory extends RiceType {
  batches: InventoryBatch[]
  variants: RiceTypeVariant[]
}

// ─── Helpers (pure, exported so components can use them) ──────────────────────

export function computeStockSummary(batches: InventoryBatch[]): StockSummary {
  const active = batches.filter((b) => b.status !== 2)

  const sealedMap: Record<number, number> = {}
  const openedList: { weight: number; kgRemaining: number }[] = []
  let totalKg = 0

  for (const batch of active) {
    const weight = batch.weight_kg ?? 50
    const sealedCount = batch.sacks_remaining - batch.opened_sacks_count
    const openedCount = batch.opened_sacks_count

    if (sealedCount > 0) {
      sealedMap[weight] = (sealedMap[weight] ?? 0) + sealedCount
      totalKg += sealedCount * weight
    }

    if (openedCount > 0) {
      const kgRem = batch.opened_kg_remaining ?? 0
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

export function formatKg(kg: number): string {
  return `${kg.toLocaleString("en-PH")} kg`
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export interface UseInventoryResult {
  combined: RiceTypeWithInventory[]
  regularRice: RiceTypeWithInventory[]
  specialRice: RiceTypeWithInventory[]
  suppliers: Supplier[]
  lowStockCount: number
  isLoading: boolean
}

export function useInventory(): UseInventoryResult {
  const riceTypes = useLiveQuery(() => db.rice_types.toArray(), [])
  const variants  = useLiveQuery(() => db.rice_type_variants.toArray(), [])
  const batches   = useLiveQuery(() => db.inventory_batches.toArray(), [])
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? []

  const combined = React.useMemo<RiceTypeWithInventory[]>(() => {
    if (!riceTypes || !variants || !batches) return []
    return riceTypes.map((rt) => ({
      ...rt,
      variants: variants.filter((v) => v.rice_type_id === rt.id),
      batches:  batches.filter((b) => b.rice_type_id === rt.id),
    }))
  }, [riceTypes, variants, batches])

  const regularRice = combined.filter((rt) => !isSpecialRice(rt.variants))
  const specialRice = combined.filter((rt) => isSpecialRice(rt.variants))

  const lowStockCount = combined.filter((rt) => {
    const s = computeStockSummary(rt.batches)
    return s.status === "low" || s.status === "empty"
  }).length

  const isLoading =
    riceTypes === undefined || variants === undefined || batches === undefined

  return { combined, regularRice, specialRice, suppliers, lowStockCount, isLoading }
}