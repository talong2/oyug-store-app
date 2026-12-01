// src/lib/pricing.ts
// Helpers for cost and suggested selling price.
// The family usually adds ₱1 or ₱2 per kg on top of the cost as profit.

import type { InventoryBatch, PurchaseOrder } from "@/db/db"

export const MARKUP_OPTIONS = [1, 2] as const

/** Cost of one kg for a purchase order (cost per sack ÷ kg per sack). */
export function costPerKgOf(po: Pick<PurchaseOrder, "cost_per_sack" | "sack_kg">): number {
  return po.sack_kg > 0 ? po.cost_per_sack / po.sack_kg : 0
}

// Round UP to the nearest ₱0.50 so the markup is never eaten by rounding.
// The tiny epsilon stops float dust (194.00000000000003) from bumping it a step.
function roundUpToHalf(n: number): number {
  return Math.ceil(n * 2 - 1e-9) / 2
}

export function suggestPricePerKg(costPerKg: number, markup: number): number {
  return roundUpToHalf(costPerKg + markup)
}

export function suggestPackPrice(costPerKg: number, markup: number, weightKg: number): number {
  return roundUpToHalf(costPerKg + markup) * weightKg
}

/** The most recent purchase order for each rice type (by date, then id). */
export function latestPurchaseByRiceType(
  purchaseOrders: PurchaseOrder[],
): Map<number, PurchaseOrder> {
  const latest = new Map<number, PurchaseOrder>()
  const time = (po: PurchaseOrder) => (po.created_at ? new Date(po.created_at).getTime() : 0)

  for (const po of purchaseOrders) {
    const current = latest.get(po.rice_type_id)
    if (
      !current ||
      time(po) > time(current) ||
      (time(po) === time(current) && (po.id ?? 0) > (current.id ?? 0))
    ) {
      latest.set(po.rice_type_id, po)
    }
  }
  return latest
}

/** Lowest and highest cost per kg among batches that still have stock. */
export function stockCostRange(
  batches: InventoryBatch[],
  purchaseOrdersById: Map<number, PurchaseOrder>,
): { min: number; max: number } | null {
  let min = Infinity
  let max = -Infinity

  for (const b of batches) {
    if (b.status === 2 || b.sacks_remaining <= 0) continue
    const po = purchaseOrdersById.get(b.purchase_order_id)
    if (!po) continue
    const c = costPerKgOf(po)
    if (c < min) min = c
    if (c > max) max = c
  }
  return min === Infinity ? null : { min, max }
}

/** A pile of rice still on hand that was bought at one cost per kg. */
export interface StockLot {
  kg: number
  costPerKg: number
}

/** Kg still in stock per batch (sealed sacks + the opened sack), with that batch's real cost. */
export function stockLotsOf(
  batches: InventoryBatch[],
  purchaseOrdersById: Map<number, PurchaseOrder>,
): StockLot[] {
  const lots: StockLot[] = []
  for (const b of batches) {
    if (b.status === 2) continue
    const po = purchaseOrdersById.get(b.purchase_order_id)
    if (!po) continue
    const costPerKg = costPerKgOf(po)
    const sealedKg = Math.max(b.sacks_remaining - b.open_sacks_count, 0) * po.sack_kg
    const openKg = b.open_sacks_count > 0 ? b.open_kg_remaining ?? 0 : 0
    const kg = sealedKg + openKg
    if (kg > 0) lots.push({ kg, costPerKg })
  }
  return lots
}

export function totalLotKg(lots: StockLot[]): number {
  return lots.reduce((sum, l) => sum + l.kg, 0)
}

/** Profit if everything on hand sold at this price per kg (uses each batch's real cost). */
export function profitOnStock(lots: StockLot[], pricePerKg: number): number {
  return lots.reduce((sum, l) => sum + l.kg * (pricePerKg - l.costPerKg), 0)
}