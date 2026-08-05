import { supabase } from "../supabase"
import { db } from "@/db/db"
import type {
  RiceType,
  RiceTypeVariant,
  PurchaseOrder,
  PurchaseItem,
  InventoryBatch,
} from "@/db/db"

// ─── Push: local unsynced rows → Supabase ──────────────────────────────────
// Order matters: parents must be pushed (and get a supabase_id) before
// children that reference them by local id.

async function pushRiceTypes(): Promise<void> {
  const rows = await db.rice_types.filter((r) => r.synced !== true).toArray()
  for (const row of rows) {
    const { data, error } = await supabase
      .from("rice_types")
      .insert({
        name: row.name,
        description: row.description,
        is_active: row.is_active,
      })
      .select("id")
      .single()

    if (error || !data) {
      console.error("Failed to push rice_type", row.id, error)
      continue
    }

    await db.rice_types.update(row.id!, {
      supabase_id: data.id,
      synced: true,
    })
  }
}

async function pushRiceTypeVariants(): Promise<void> {
  const rows = await db.rice_type_variants.filter((r) => r.synced !== true).toArray()
  for (const row of rows) {
    const parent = await db.rice_types.get(row.rice_type_id)
    if (!parent?.supabase_id) continue // parent not synced yet, retry next round

    const { data, error } = await supabase
      .from("rice_types_variants")
      .insert({
        rice_type_id: parent.supabase_id,
        weight_kg: row.weight_kg,
        selling_price: row.selling_price,
        is_sack: row.is_sack,
      })
      .select("id")
      .single()

    if (error || !data) {
      console.error("Failed to push rice_type_variant", row.id, error)
      continue
    }

    await db.rice_type_variants.update(row.id!, {
      supabase_id: data.id,
      synced: true,
    })
  }
}

async function pushPurchaseOrders(): Promise<void> {
  const rows = await db.purchase_orders.filter((r) => r.synced !== true).toArray()
  for (const row of rows) {
    const { data, error } = await supabase
      .from("purchase_orders")
      .insert({
        supplier_id: row.supplier_id, // suppliers keep shared ids, see note below
        received_by_user_id: row.received_by_user_id,
        total_cost: row.total_cost,
      })
      .select("id")
      .single()

    if (error || !data) {
      console.error("Failed to push purchase_order", row.id, error)
      continue
    }

    await db.purchase_orders.update(row.id!, {
      supabase_id: data.id,
      synced: true,
    })
  }
}

async function pushPurchaseItems(): Promise<void> {
  const rows = await db.purchase_items.filter((r) => r.synced !== true).toArray()
  for (const row of rows) {
    const parentOrder = await db.purchase_orders.get(row.purchase_order_id)
    const parentRiceType = await db.rice_types.get(row.rice_type_id)
    if (!parentOrder?.supabase_id || !parentRiceType?.supabase_id) continue

    const { data, error } = await supabase
      .from("purchase_items")
      .insert({
        purchase_order_id: parentOrder.supabase_id,
        rice_type_id: parentRiceType.supabase_id,
        quantity_sacks: row.quantity_sacks,
        sack_weight_kg: row.sack_weight_kg,
        cost_per_kg: row.cost_per_kg,
      })
      .select("id")
      .single()

    if (error || !data) {
      console.error("Failed to push purchase_item", row.id, error)
      continue
    }

    await db.purchase_items.update(row.id!, {
      supabase_id: data.id,
      synced: true,
    })
  }
}

async function pushInventoryBatches(): Promise<void> {
  const rows = await db.inventory_batches.filter((r) => r.synced !== true).toArray()
  for (const row of rows) {
    const parentRiceType = await db.rice_types.get(row.rice_type_id)
    const parentPurchaseItem = await db.purchase_items.get(row.source_purchase_item_id)
    if (!parentRiceType?.supabase_id || !parentPurchaseItem?.supabase_id) continue

    const { data, error } = await supabase
      .from("inventory_batches")
      .insert({
        rice_type_id: parentRiceType.supabase_id,
        source_purchase_item_id: parentPurchaseItem.supabase_id,
        sacks_remaining: row.sacks_remaining,
        opened_sacks_count: row.opened_sacks_count,
        status: row.status,
        weight_kg: row.weight_kg,
        opened_kg_remaining: row.opened_kg_remaining,
      })
      .select("id")
      .single()

    if (error || !data) {
      console.error("Failed to push inventory_batch", row.id, error)
      continue
    }

    await db.inventory_batches.update(row.id!, {
      supabase_id: data.id,
      synced: true,
    })
  }
}

export async function pushPendingChanges(): Promise<void> {
  // strict order: each step depends on supabase_ids set by the previous one
  await pushRiceTypes()
  await pushRiceTypeVariants()
  await pushPurchaseOrders()
  await pushPurchaseItems()
  await pushInventoryBatches()
}

// ─── Pull: Supabase rows → local, upserted by supabase_id ─────────────────
// Same dependency order, so FK lookups against already-pulled parents work.

async function pullRiceTypes(): Promise<void> {
  const { data, error } = await supabase.from("rice_types").select("*")
  if (error || !data) return

  for (const remote of data) {
    const existing = await db.rice_types.where("supabase_id").equals(remote.id).first()
    const payload: RiceType = {
      supabase_id: remote.id,
      name: remote.name,
      description: remote.description,
      is_active: remote.is_active,
      created_at: remote.created_at ? new Date(remote.created_at) : new Date(),
      synced: true,
    }
    if (existing) {
      await db.rice_types.update(existing.id!, payload)
    } else {
      await db.rice_types.add(payload)
    }
  }
}

async function pullRiceTypeVariants(): Promise<void> {
  const { data, error } = await supabase.from("rice_types_variants").select("*")
  if (error || !data) return

  for (const remote of data) {
    const parent = await db.rice_types.where("supabase_id").equals(remote.rice_type_id).first()
    if (!parent) continue // parent hasn't been pulled yet, will catch up next sync

    const existing = await db.rice_type_variants.where("supabase_id").equals(remote.id).first()
    const payload: RiceTypeVariant = {
      supabase_id: remote.id,
      rice_type_id: parent.id!,
      weight_kg: remote.weight_kg,
      selling_price: remote.selling_price,
      is_sack: remote.is_sack,
      created_at: remote.created_at ? new Date(remote.created_at) : new Date(),
      synced: true,
    }
    if (existing) {
      await db.rice_type_variants.update(existing.id!, payload)
    } else {
      await db.rice_type_variants.add(payload)
    }
  }
}

async function pullPurchaseOrders(): Promise<void> {
  const { data, error } = await supabase.from("purchase_orders").select("*")
  if (error || !data) return

  for (const remote of data) {
    const existing = await db.purchase_orders.where("supabase_id").equals(remote.id).first()
    const payload: PurchaseOrder = {
      supabase_id: remote.id,
      supplier_id: remote.supplier_id,
      received_by_user_id: remote.received_by_user_id,
      total_cost: remote.total_cost,
      created_at: remote.created_at ? new Date(remote.created_at) : new Date(),
      synced: true,
    }
    if (existing) {
      await db.purchase_orders.update(existing.id!, payload)
    } else {
      await db.purchase_orders.add(payload)
    }
  }
}

async function pullPurchaseItems(): Promise<void> {
  const { data, error } = await supabase.from("purchase_items").select("*")
  if (error || !data) return

  for (const remote of data) {
    const parentOrder = await db.purchase_orders.where("supabase_id").equals(remote.purchase_order_id).first()
    const parentRiceType = await db.rice_types.where("supabase_id").equals(remote.rice_type_id).first()
    if (!parentOrder || !parentRiceType) continue

    const existing = await db.purchase_items.where("supabase_id").equals(remote.id).first()
    const payload: PurchaseItem = {
      supabase_id: remote.id,
      purchase_order_id: parentOrder.id!,
      rice_type_id: parentRiceType.id!,
      quantity_sacks: remote.quantity_sacks,
      sack_weight_kg: remote.sack_weight_kg,
      cost_per_kg: remote.cost_per_kg,
      created_at: remote.created_at ? new Date(remote.created_at) : new Date(),
      synced: true,
    }
    if (existing) {
      await db.purchase_items.update(existing.id!, payload)
    } else {
      await db.purchase_items.add(payload)
    }
  }
}

async function pullInventoryBatches(): Promise<void> {
  const { data, error } = await supabase.from("inventory_batches").select("*")
  if (error || !data) return

  for (const remote of data) {
    const parentRiceType = await db.rice_types.where("supabase_id").equals(remote.rice_type_id).first()
    const parentPurchaseItem = await db.purchase_items.where("supabase_id").equals(remote.source_purchase_item_id).first()
    if (!parentRiceType || !parentPurchaseItem) continue

    const existing = await db.inventory_batches.where("supabase_id").equals(remote.id).first()
    const payload: InventoryBatch = {
      supabase_id: remote.id,
      rice_type_id: parentRiceType.id!,
      source_purchase_item_id: parentPurchaseItem.id!,
      sacks_remaining: remote.sacks_remaining,
      opened_sacks_count: remote.opened_sacks_count,
      status: remote.status,
      weight_kg: remote.weight_kg,
      opened_kg_remaining: remote.opened_kg_remaining,
      created_at: remote.created_at ? new Date(remote.created_at) : new Date(),
      synced: true,
    }
    if (existing) {
      await db.inventory_batches.update(existing.id!, payload)
    } else {
      await db.inventory_batches.add(payload)
    }
  }
}

export async function pullRemoteChanges(): Promise<void> {
  await pullRiceTypes()
  await pullRiceTypeVariants()
  await pullPurchaseOrders()
  await pullPurchaseItems()
  await pullInventoryBatches()
}

// ─── Combined entry point ──────────────────────────────────────────────────

export async function syncAll(): Promise<void> {
  await syncSuppliersFromSupabase()
  await pushPendingChanges()
  await pullRemoteChanges()
}


export async function syncSuppliersFromSupabase(): Promise<void> {
  const { data, error } = await supabase
    .from("suppliers")
    .select("id, name, contact_number, address, created_at")

  if (error) {
    console.error("Failed to sync suppliers:", error)
    return
  }

  if (!data || data.length === 0) return

  await db.suppliers.clear()
  await db.suppliers.bulkAdd(
    data.map((s) => ({
      id: s.id,
      name: s.name,
      contact_number: s.contact_number ?? "",
      address: s.address ?? "",
      created_at: s.created_at ? new Date(s.created_at) : new Date(),
    }))
  )
}