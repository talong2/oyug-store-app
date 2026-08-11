import { db } from "@/db/db"
import { getSession } from "@/services/auth.service"

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AddRiceTypePayload {
  name: string
  description: string
  isSpecial: boolean
  supplierId: number
  sackCount: number
  sackWeight: number
  costPerSack: number
}

export interface AddStockPayload {
  riceTypeId: number
  supplierId: number
  sackCount: number
  sackWeight: number
  costPerSack: number
  isSpecial: boolean
}

// ─── Writes ───────────────────────────────────────────────────────────────────

export async function addRiceTypeWithInitialDelivery(
  payload: AddRiceTypePayload,
): Promise<void> {
  const session = await getSession()
  if (!session) throw new Error("Not logged in — cannot record who received this delivery.")
  const receivedByUserId = session.userId

  const {
    name,
    description,
    isSpecial,
    supplierId,
    sackCount,
    sackWeight,
    costPerSack,
  } = payload

  const totalCost = sackCount * costPerSack

  await db.transaction(
    "rw",
    [db.rice_types, db.rice_type_variants, db.purchase_orders, db.inventory_batches],
    async () => {
      const riceTypeId = await db.rice_types.add({
        name: name.trim(),
        description: description.trim(),
        is_active: true,
        created_at: new Date(),
        synced: false,
      })

      if (isSpecial) {
        await db.rice_type_variants.bulkAdd([
          { rice_type_id: riceTypeId, weight_kg: 5,  selling_price: 0, is_sack: false, created_at: new Date(), synced: false },
          { rice_type_id: riceTypeId, weight_kg: 10, selling_price: 0, is_sack: false, created_at: new Date(), synced: false },
        ])
      } else {
        await db.rice_type_variants.bulkAdd([
          { rice_type_id: riceTypeId, weight_kg: 1,  selling_price: 0, is_sack: false, created_at: new Date(), synced: false },
          { rice_type_id: riceTypeId, weight_kg: 25, selling_price: 0, is_sack: true,  created_at: new Date(), synced: false },
          { rice_type_id: riceTypeId, weight_kg: 50, selling_price: 0, is_sack: true,  created_at: new Date(), synced: false },
        ])
      }

      const purchaseOrderId = await db.purchase_orders.add({
        supplier_id: supplierId,
        received_by_user_id: receivedByUserId,
        total_cost: totalCost,
        rice_type_id: riceTypeId,
        sack_quan: sackCount,
        cost_per_sack: costPerSack,
        is_special: isSpecial,
        sack_kg: sackWeight,
        created_at: new Date(),
        synced: false,
      })

      await db.inventory_batches.add({
        purchase_order_id: purchaseOrderId,
        rice_type_id: riceTypeId,
        sacks_remaining: sackCount,
        open_sacks_count: 0,
        open_kg_remaining: 0,
        status: 0,
        created_at: new Date(),
        synced: false,
      })
    },
  )
}

export async function addStock(payload: AddStockPayload): Promise<void> {
  const session = await getSession()
  if (!session) throw new Error("Not logged in — cannot record who received this delivery.")
  const receivedByUserId = session.userId

  const { riceTypeId, supplierId, sackCount, sackWeight, costPerSack, isSpecial } = payload
  const totalCost = sackCount * costPerSack

  await db.transaction(
    "rw",
    [db.purchase_orders, db.inventory_batches],
    async () => {
      const purchaseOrderId = await db.purchase_orders.add({
        supplier_id: supplierId,
        received_by_user_id: receivedByUserId,
        total_cost: totalCost,
        rice_type_id: riceTypeId,
        sack_quan: sackCount,
        cost_per_sack: costPerSack,
        is_special: isSpecial,
        sack_kg: sackWeight,
        created_at: new Date(),
        synced: false,
      })

      await db.inventory_batches.add({
        purchase_order_id: purchaseOrderId,
        rice_type_id: riceTypeId,
        sacks_remaining: sackCount,
        open_sacks_count: 0,
        open_kg_remaining: 0,
        status: 0,
        created_at: new Date(),
        synced: false,
      })
    },
  )
}