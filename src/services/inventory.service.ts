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
  costPerKg: number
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

  const costPerKg = costPerSack / sackWeight
  const totalCost = sackCount * costPerSack

  await db.transaction(
    "rw",
    [
      db.rice_types,
      db.rice_type_variants,
      db.purchase_orders,
      db.purchase_items,
      db.inventory_batches,
    ],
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
        created_at: new Date(),
        synced: false,
      })

      const purchaseItemId = await db.purchase_items.add({
        purchase_order_id: purchaseOrderId,
        rice_type_id: riceTypeId,
        quantity_sacks: sackCount,
        sack_weight_kg: sackWeight,
        cost_per_kg: costPerKg,
        created_at: new Date(),
        synced: false,
      })

      await db.inventory_batches.add({
        rice_type_id: riceTypeId,
        source_purchase_item_id: purchaseItemId,
        sacks_remaining: sackCount,
        opened_sacks_count: 0,
        status: 0,
        created_at: new Date(),
        weight_kg: sackWeight,
        opened_kg_remaining: 0,
        synced: false,
      })
    },
  )
}

export async function addStock(payload: AddStockPayload): Promise<void> {
  const session = await getSession()
  if (!session) throw new Error("Not logged in — cannot record who received this delivery.")
  const receivedByUserId = session.userId

  const { riceTypeId, supplierId, sackCount, sackWeight, costPerKg } = payload
  const totalCost = sackCount * sackWeight * costPerKg

  await db.transaction(
    "rw",
    [db.purchase_orders, db.purchase_items, db.inventory_batches],
    async () => {
      const purchaseOrderId = await db.purchase_orders.add({
        supplier_id: supplierId,
        received_by_user_id: receivedByUserId,
        total_cost: totalCost,
        created_at: new Date(),
        synced: false,
      })

      const purchaseItemId = await db.purchase_items.add({
        purchase_order_id: purchaseOrderId,
        rice_type_id: riceTypeId,
        quantity_sacks: sackCount,
        sack_weight_kg: sackWeight,
        cost_per_kg: costPerKg,
        created_at: new Date(),
        synced: false,
      })

      await db.inventory_batches.add({
        rice_type_id: riceTypeId,
        source_purchase_item_id: purchaseItemId,
        sacks_remaining: sackCount,
        opened_sacks_count: 0,
        status: 0,
        created_at: new Date(),
        weight_kg: sackWeight,
        opened_kg_remaining: 0,
        synced: false,
      })
    },
  )
}