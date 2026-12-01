import { db } from "@/db/db"
import { getSession } from "@/services/auth.service"

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CreateSalePayload {
  variantId: number
  riceTypeId: number
  weightKg: number // pack size of the variant sold — 1 means "per kg"
  quantity: number // number of packs, or kg if weightKg === 1
  unitPrice: number
  /**
   * Optional agreed price for the whole sale (e.g. a negotiated discount).
   * When set, this is what gets recorded as the sale total instead of unitPrice × quantity.
   */
  totalOverride?: number
  customerName?: string
}

interface BatchDeductionRecord {
  inventoryBatchId: number
  kgDeducted: number
  costPerKgSnapshot: number
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateReceiptNumber() {
  const now = new Date()
  const y = now.getFullYear()
  const stamp = now.getTime().toString().slice(-8)
  return `OYUG-${y}-${stamp}`
}

// Kg values can now be fractional (0.25, 0.5, 0.75...). Round to 3 decimals so
// repeated subtractions don't leave float dust like 0.30000000000000004.
const roundKg = (n: number) => Math.round(n * 1000) / 1000

// ─── Main entry point ──────────────────────────────────────────────────────────

export async function createSale(payload: CreateSalePayload): Promise<number> {
  const session = await getSession()
  if (!session) throw new Error("Not logged in — cannot record who made this sale.")

  const { variantId, riceTypeId, weightKg, quantity, unitPrice, totalOverride, customerName } = payload
  if (totalOverride !== undefined && !(Number.isFinite(totalOverride) && totalOverride > 0)) {
    throw new Error("The agreed price must be more than 0.")
  }
  const total =
    totalOverride !== undefined
      ? Math.round(totalOverride * 100) / 100
      : Math.round(unitPrice * quantity * 100) / 100

  return db.transaction(
    "rw",
    [db.sales, db.inventory_batches, db.purchase_orders, db.sale_batch_deductions],
    async () => {
      // 1. Deduct stock before committing the sale, so a stockout throws
      //    and rolls back the whole transaction instead of half-selling.
      //    Collects which batch(es) were drawn from, for the audit trail.
      const deductions =
        weightKg === 1
          ? await deductPerKg(riceTypeId, quantity)
          : await deductWholeSacks(riceTypeId, weightKg, quantity)

      // 2. Create the sale row
      const saleId = await db.sales.add({
        sold_by_user_id: session.userId,
        total,
        receipt_number: generateReceiptNumber(),
        rice_type_variant_id: variantId,
        quantity,
        customer_name: customerName?.trim() || undefined,
        created_at: new Date(),
        synced: false,
      })

      // 3. Batch audit trail — which batch(es), how much, at what cost
      await db.sale_batch_deductions.bulkAdd(
        deductions.map((d) => ({
          sale_id: saleId,
          inventory_batch_id: d.inventoryBatchId,
          kg_deducted: d.kgDeducted,
          cost_per_kg_snapshot: d.costPerKgSnapshot,
          created_at: new Date(),
          synced: false,
        })),
      )

      return saleId
    },
  )
}

// ─── Inventory deduction ────────────────────────────────────────────────────
//
// Batches don't carry their own weight_kg or cost — those live on the parent
// purchase_order (sack_kg, cost_per_sack) now, since a PO is a single
// rice-type delivery. Every deduction fetches the parent PO to snapshot
// cost_per_kg at the moment of sale, for accurate profit reporting even if
// prices change later.
//
// - Pack/sack-sized variants (5/10/25/50kg) sell whole sacks: deduct from the
//   oldest matching batch's `sacks_remaining`.
// - The per-kg variant (weightKg === 1) eats into whatever is already opened
//   (`open_kg_remaining`) first, then auto-opens a fresh sealed sack from
//   that rice type when the currently opened stock runs out.

async function deductWholeSacks(
  riceTypeId: number,
  weightKg: number,
  sacksNeeded: number,
): Promise<BatchDeductionRecord[]> {
  const batches = await db.inventory_batches
    .where("rice_type_id")
    .equals(riceTypeId)
    .filter((b) => b.status !== 2)
    .sortBy("created_at")

  const poIds = [...new Set(batches.map((b) => b.purchase_order_id))]
  const pos = await db.purchase_orders.bulkGet(poIds)
  const poById = new Map(pos.filter(Boolean).map((po) => [po!.id!, po!]))

  const matching = batches.filter((b) => poById.get(b.purchase_order_id)?.sack_kg === weightKg)

  const deductions: BatchDeductionRecord[] = []
  let remaining = sacksNeeded

  for (const batch of matching) {
    if (remaining <= 0) break
    const sealed = batch.sacks_remaining - batch.open_sacks_count
    if (sealed <= 0) continue

    const take = Math.min(sealed, remaining)
    const newSacksRemaining = batch.sacks_remaining - take
    await db.inventory_batches.update(batch.id!, {
      sacks_remaining: newSacksRemaining,
      status: newSacksRemaining <= 0 ? 2 : batch.status,
      synced: false,
    })

    const po = poById.get(batch.purchase_order_id)!
    deductions.push({
      inventoryBatchId: batch.id!,
      kgDeducted: take * weightKg,
      costPerKgSnapshot: po.cost_per_sack / po.sack_kg,
    })

    remaining -= take
  }

  if (remaining > 0) {
    throw new Error(`Not enough sealed ${weightKg}kg sacks in stock.`)
  }

  return deductions
}

async function deductPerKg(
  riceTypeId: number,
  kgNeeded: number,
): Promise<BatchDeductionRecord[]> {
  const deductions: BatchDeductionRecord[] = []
  let remaining = kgNeeded

  // Use up whatever's already opened first
  const openedBatches = await db.inventory_batches
    .where("rice_type_id")
    .equals(riceTypeId)
    .filter(
      (b) => b.open_sacks_count > 0 && b.open_kg_remaining > 0 && b.status !== 2,
    )
    .sortBy("created_at")

  for (const batch of openedBatches) {
    if (remaining <= 0) break
    const take = roundKg(Math.min(batch.open_kg_remaining, remaining))
    await db.inventory_batches.update(batch.id!, {
      open_kg_remaining: roundKg(batch.open_kg_remaining - take),
      synced: false,
    })

    const po = await db.purchase_orders.get(batch.purchase_order_id)
    deductions.push({
      inventoryBatchId: batch.id!,
      kgDeducted: take,
      costPerKgSnapshot: po ? po.cost_per_sack / po.sack_kg : 0,
    })

    remaining = roundKg(remaining - take)
  }

  // Open new sealed sacks as needed
  while (remaining > 0) {
    const sealedBatch = await db.inventory_batches
      .where("rice_type_id")
      .equals(riceTypeId)
      .filter((b) => b.sacks_remaining - b.open_sacks_count > 0 && b.status !== 2)
      .sortBy("created_at")
      .then((rows) => rows[0])

    if (!sealedBatch) {
      throw new Error("Not enough loose stock to fulfill this per-kg sale.")
    }

    const po = await db.purchase_orders.get(sealedBatch.purchase_order_id)
    const sackWeight = po?.sack_kg ?? 50
    const costPerKg = po ? po.cost_per_sack / po.sack_kg : 0

    const take = roundKg(Math.min(sackWeight, remaining))
    await db.inventory_batches.update(sealedBatch.id!, {
      open_sacks_count: sealedBatch.open_sacks_count + 1,
      open_kg_remaining: roundKg(sealedBatch.open_kg_remaining + sackWeight - take),
      synced: false,
    })

    deductions.push({
      inventoryBatchId: sealedBatch.id!,
      kgDeducted: take,
      costPerKgSnapshot: costPerKg,
    })

    remaining = roundKg(remaining - take)
  }

  return deductions
}