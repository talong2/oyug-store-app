import { supabase } from "../supabase"
import { db } from "@/db/db"
import type {
  RiceType,
  RiceTypeVariant,
  PurchaseOrder,
  InventoryBatch,
  Sale,
  SaleBatchDeduction,
  CreditCust,
  CreditTransaction,
  PriceHistory,
  Expense,
} from "@/db/db"
import { toast } from "sonner"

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

    // Existing row already synced before (e.g. a price edit) → update, not insert.
    if (row.supabase_id) {
      const { error } = await supabase
        .from("rice_types_variants")
        .update({
          weight_kg: row.weight_kg,
          selling_price: row.selling_price,
          is_sack: row.is_sack,
        })
        .eq("id", row.supabase_id)

      if (error) {
        console.error("Failed to update rice_type_variant", row.id, error)
        continue
      }
      await db.rice_type_variants.update(row.id!, { synced: true })
      continue
    }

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
    const parentRiceType = await db.rice_types.get(row.rice_type_id)
    if (!parentRiceType?.supabase_id) continue // parent not synced yet, retry next round

    const { data, error } = await supabase
      .from("purchase_order")
      .insert({
        supplier_id: row.supplier_id,
        received_by_user_id: row.received_by_user_id,
        total_cost: row.total_cost,
        rice_type_id: parentRiceType.supabase_id,
        sack_quan: row.sack_quan,
        cost_per_sack: row.cost_per_sack,
        is_special: row.is_special,
        sack_kg: row.sack_kg,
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

async function pushInventoryBatches(): Promise<void> {
  const rows = await db.inventory_batches.filter((r) => r.synced !== true).toArray()
  for (const row of rows) {
    const parentPO = await db.purchase_orders.get(row.purchase_order_id)
    const parentRiceType = await db.rice_types.get(row.rice_type_id)
    if (!parentPO?.supabase_id || !parentRiceType?.supabase_id) continue

    // Batch already synced before (e.g. a sale decremented sacks_remaining
    // on a batch pushed previously) → update, not insert.
    if (row.supabase_id) {
      const { error } = await supabase
        .from("inventory_batches")
        .update({
          sacks_remaining: row.sacks_remaining,
          open_sacks_count: row.open_sacks_count,
          open_kg_remaining: row.open_kg_remaining,
          status: row.status,
        })
        .eq("id", row.supabase_id)

      if (error) {
        console.error("Failed to update inventory_batch", row.id, error)
        continue
      }
      await db.inventory_batches.update(row.id!, { synced: true })
      continue
    }

    const { data, error } = await supabase
      .from("inventory_batches")
      .insert({
        purchase_order_id: parentPO.supabase_id,
        rice_type_id: parentRiceType.supabase_id,
        sacks_remaining: row.sacks_remaining,
        open_sacks_count: row.open_sacks_count,
        open_kg_remaining: row.open_kg_remaining,
        status: row.status,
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

async function pushSales(): Promise<void> {
  const rows = await db.sales.filter((r) => r.synced !== true).toArray()
  for (const row of rows) {
    const parentVariant = await db.rice_type_variants.get(row.rice_type_variant_id)
    if (!parentVariant?.supabase_id) continue // parent not synced yet, retry next round

    const { data, error } = await supabase
      .from("sales")
      .insert({
        sold_by_user_id: row.sold_by_user_id,
        total: row.total,
        receipt_number: row.receipt_number,
        rice_type_variant_id: parentVariant.supabase_id,
        quantity: row.quantity,
        customer_name: row.customer_name ?? null,
      })
      .select("id")
      .single()

    if (error || !data) {
      console.error("Failed to push sale", row.id, error)
      continue
    }

    await db.sales.update(row.id!, {
      supabase_id: data.id,
      synced: true,
    })
  }
}

async function pushSaleBatchDeductions(): Promise<void> {
  const rows = await db.sale_batch_deductions.filter((r) => r.synced !== true).toArray()
  for (const row of rows) {
    const parentSale = await db.sales.get(row.sale_id)
    const parentBatch = await db.inventory_batches.get(row.inventory_batch_id)
    if (!parentSale?.supabase_id || !parentBatch?.supabase_id) continue

    const { data, error } = await supabase
      .from("sale_batch_deductions")
      .insert({
        sale_id: parentSale.supabase_id,
        inventory_batch_id: parentBatch.supabase_id,
        kg_deducted: row.kg_deducted,
        cost_per_kg_snapshot: row.cost_per_kg_snapshot,
      })
      .select("id")
      .single()

    if (error || !data) {
      console.error("Failed to push sale_batch_deduction", row.id, error)
      continue
    }

    await db.sale_batch_deductions.update(row.id!, {
      supabase_id: data.id,
      synced: true,
    })
  }
}

async function pushExpenses(): Promise<void> {
  const rows = await db.expenses.filter((r) => r.synced !== true).toArray()
  for (const row of rows) {
    const { data, error } = await supabase
      .from("expenses")
      .insert({
        amount: row.amount,
        description: row.description,
        expense_date: row.expense_date.toISOString().slice(0, 10), // date only
        recorded_by_user_id: row.recorded_by_user_id,
      })
      .select("id")
      .single()

    if (error || !data) {
      console.error("Failed to push expense", row.id, error)
      continue
    }

    await db.expenses.update(row.id!, {
      supabase_id: data.id,
      synced: true,
    })
  }
}

async function pullExpenses(): Promise<void> {
  const { data, error } = await supabase.from("expenses").select("*")
  if (error || !data) return

  for (const remote of data) {
    const existing = await db.expenses.where("supabase_id").equals(remote.id).first()
    const payload: Expense = {
      supabase_id: remote.id,
      amount: remote.amount,
      description: remote.description,
      expense_date: new Date(remote.expense_date),
      recorded_by_user_id: remote.recorded_by_user_id,
      created_at: remote.created_at ? new Date(remote.created_at) : new Date(),
      synced: true,
    }
    if (existing) {
      await db.expenses.update(existing.id!, payload)
    } else {
      await db.expenses.add(payload)
    }
  }
}

async function pushCreditCustomers(): Promise<void> {
  const rows = await db.credit_customers.filter((r) => r.synced !== true).toArray()
  for (const row of rows) {
    const { data, error } = await supabase
      .from("credit_customers")
      .insert({
        full_name: row.full_name,
        contact_number: row.contact_number,
        address: row.address,
        notes: row.notes,
      })
      .select("id")
      .single()

    if (error || !data) {
      console.error("Failed to push credit_customer", row.id, error)
      continue
    }

    await db.credit_customers.update(row.id!, {
      supabase_id: data.id,
      synced: true,
    })
  }
}

async function pushCreditTransactions(): Promise<void> {
  const rows = await db.credit_transactions.filter((r) => r.synced !== true).toArray()
  for (const row of rows) {
    const parentCustomer = await db.credit_customers.get(row.customer_id)
    const parentSale = await db.sales.get(row.sale_id)
    if (!parentCustomer?.supabase_id || !parentSale?.supabase_id) continue

    // A payment against an already-pushed credit transaction → update.
    if (row.supabase_id) {
      const { error } = await supabase
        .from("credit_transactions")
        .update({
          amount_paid: row.amount_paid,
          status: row.status,
        })
        .eq("id", row.supabase_id)

      if (error) {
        console.error("Failed to update credit_transaction", row.id, error)
        continue
      }
      await db.credit_transactions.update(row.id!, { synced: true })
      continue
    }

    const { data, error } = await supabase
      .from("credit_transactions")
      .insert({
        customer_id: parentCustomer.supabase_id,
        sale_id: parentSale.supabase_id,
        amount: row.amount,
        amount_paid: row.amount_paid,
        status: row.status, // shared reference id (credit_statuses)
      })
      .select("id")
      .single()

    if (error || !data) {
      console.error("Failed to push credit_transaction", row.id, error)
      continue
    }

    await db.credit_transactions.update(row.id!, {
      supabase_id: data.id,
      synced: true,
    })
  }
}

export async function pushPendingChanges(): Promise<void> {
  await pushRiceTypes()
  await pushRiceTypeVariants()
  await pushPriceHistory()
  await pushPurchaseOrders()
  await pushInventoryBatches()
  await pushSales()
  await pushSaleBatchDeductions()
  await pushExpenses()
  await pushCreditCustomers()
  await pushCreditTransactions()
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
  const { data, error } = await supabase.from("purchase_order").select("*")
  if (error || !data) return

  for (const remote of data) {
    const parentRiceType = await db.rice_types.where("supabase_id").equals(remote.rice_type_id).first()
    if (!parentRiceType) continue // parent hasn't been pulled yet, will catch up next sync

    const existing = await db.purchase_orders.where("supabase_id").equals(remote.id).first()
    const payload: PurchaseOrder = {
      supabase_id: remote.id,
      supplier_id: remote.supplier_id,
      received_by_user_id: remote.received_by_user_id,
      total_cost: remote.total_cost,
      rice_type_id: parentRiceType.id!,
      sack_quan: remote.sack_quan,
      cost_per_sack: remote.cost_per_sack,
      is_special: remote.is_special,
      sack_kg: remote.sack_kg,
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

async function pullInventoryBatches(): Promise<void> {
  const { data, error } = await supabase.from("inventory_batches").select("*")
  if (error || !data) return

  for (const remote of data) {
    const parentPO = await db.purchase_orders.where("supabase_id").equals(remote.purchase_order_id).first()
    const parentRiceType = await db.rice_types.where("supabase_id").equals(remote.rice_type_id).first()
    if (!parentPO || !parentRiceType) continue

    const existing = await db.inventory_batches.where("supabase_id").equals(remote.id).first()
    const payload: InventoryBatch = {
      supabase_id: remote.id,
      purchase_order_id: parentPO.id!,
      rice_type_id: parentRiceType.id!,
      sacks_remaining: remote.sacks_remaining,
      open_sacks_count: remote.open_sacks_count,
      open_kg_remaining: remote.open_kg_remaining,
      status: remote.status,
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

async function pullSales(): Promise<void> {
  const { data, error } = await supabase.from("sales").select("*")
  if (error || !data) return

  for (const remote of data) {
    const parentVariant = await db.rice_type_variants
      .where("supabase_id")
      .equals(remote.rice_type_variant_id)
      .first()
    if (!parentVariant) continue // parent hasn't been pulled yet, will catch up next sync

    const existing = await db.sales.where("supabase_id").equals(remote.id).first()
    const payload: Sale = {
      supabase_id: remote.id,
      sold_by_user_id: remote.sold_by_user_id,
      total: remote.total,
      receipt_number: remote.receipt_number,
      rice_type_variant_id: parentVariant.id!,
      quantity: remote.quantity,
      customer_name: remote.customer_name ?? undefined,
      created_at: remote.created_at ? new Date(remote.created_at) : new Date(),
      synced: true,
    }
    if (existing) {
      await db.sales.update(existing.id!, payload)
    } else {
      await db.sales.add(payload)
    }
  }
}

async function pullSaleBatchDeductions(): Promise<void> {
  const { data, error } = await supabase.from("sale_batch_deductions").select("*")
  if (error || !data) return

  for (const remote of data) {
    const parentSale = await db.sales.where("supabase_id").equals(remote.sale_id).first()
    const parentBatch = await db.inventory_batches
      .where("supabase_id")
      .equals(remote.inventory_batch_id)
      .first()
    if (!parentSale || !parentBatch) continue

    const existing = await db.sale_batch_deductions.where("supabase_id").equals(remote.id).first()
    const payload: SaleBatchDeduction = {
      supabase_id: remote.id,
      sale_id: parentSale.id!,
      inventory_batch_id: parentBatch.id!,
      kg_deducted: remote.kg_deducted,
      cost_per_kg_snapshot: remote.cost_per_kg_snapshot,
      created_at: remote.created_at ? new Date(remote.created_at) : new Date(),
      synced: true,
    }
    if (existing) {
      await db.sale_batch_deductions.update(existing.id!, payload)
    } else {
      await db.sale_batch_deductions.add(payload)
    }
  }
}
async function pullCreditCustomers(): Promise<void> {
  const { data, error } = await supabase.from("credit_customers").select("*")
  if (error || !data) return

  for (const remote of data) {
    const existing = await db.credit_customers.where("supabase_id").equals(remote.id).first()
    const payload: CreditCust = {
      supabase_id: remote.id,
      full_name: remote.full_name,
      contact_number: remote.contact_number ?? "",
      address: remote.address ?? "",
      notes: remote.notes ?? "",
      created_at: remote.created_at ? new Date(remote.created_at) : new Date(),
      synced: true,
    }
    if (existing) {
      await db.credit_customers.update(existing.id!, payload)
    } else {
      await db.credit_customers.add(payload)
    }
  }
}

async function pullCreditTransactions(): Promise<void> {
  const { data, error } = await supabase.from("credit_transactions").select("*")
  if (error || !data) return

  for (const remote of data) {
    const parentCustomer = await db.credit_customers
      .where("supabase_id")
      .equals(remote.customer_id)
      .first()
    const parentSale = await db.sales.where("supabase_id").equals(remote.sale_id).first()
    if (!parentCustomer || !parentSale) continue

    const existing = await db.credit_transactions
      .where("supabase_id")
      .equals(remote.id)
      .first()
    const payload: CreditTransaction = {
      supabase_id: remote.id,
      customer_id: parentCustomer.id!,
      sale_id: parentSale.id!,
      amount: remote.amount,
      amount_paid: remote.amount_paid,
      status: remote.status,
      created_at: remote.created_at ? new Date(remote.created_at) : new Date(),
      synced: true,
    }
    if (existing) {
      await db.credit_transactions.update(existing.id!, payload)
    } else {
      await db.credit_transactions.add(payload)
    }
  }
}

export async function pullRemoteChanges(): Promise<void> {
  await pullRiceTypes()
  await pullRiceTypeVariants()
  await pullPriceHistory()
  await pullPurchaseOrders()
  await pullInventoryBatches()
  await pullSales()
  await pullSaleBatchDeductions()
  await pullExpenses()
  await pullCreditCustomers()
  await pullCreditTransactions()
}
// ─── Combined entry point ──────────────────────────────────────────────────

type SyncStatus = "idle" | "syncing" | "success" | "error"

interface SyncSnapshot {
  lastSyncedAt: Date | null
  syncStatus: SyncStatus
}

let lastSyncedAt: Date | null = null
let syncStatus: SyncStatus = "idle"
let cachedSnapshot: SyncSnapshot = { lastSyncedAt, syncStatus }
const listeners = new Set<() => void>()

function notifyListeners() {
  cachedSnapshot = { lastSyncedAt, syncStatus }
  listeners.forEach((fn) => fn())
}

export function subscribeSyncStatus(fn: () => void) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function getSyncSnapshot(): SyncSnapshot {
  return cachedSnapshot
}


// supabase-js doesn't throw when the network is down, it returns an `error`
// object, and every push/pull step above just logs it and moves on. Without
// this check, a sync with no real internet would still end as "success".
async function assertServerReachable(): Promise<void> {
  const { error } = await supabase.from("payment_method").select("id").limit(1)
  if (error && /fetch|network|load failed/i.test(error.message)) {
    throw new Error("Server unreachable")
  }
}

export async function syncAll(): Promise<void> {
  if (syncStatus === "syncing") return // a sync is already running, don't overlap
  syncStatus = "syncing"
  notifyListeners()
  try {
    await assertServerReachable()
    await syncSuppliersFromSupabase()
    await syncReferenceTables()
    await pushPendingChanges()
    await pullRemoteChanges()
    lastSyncedAt = new Date()
    syncStatus = "success"
  } catch (err) {
    console.error("Sync failed:", err)
    toast.error("Couldn't sync with server — working offline")
    syncStatus = "error"
  } finally {
    notifyListeners()
  }
}

// ─── Reference/lookup tables ────────────────────────────────────────────────
// These are pull-only, same as suppliers: you seed them directly in Supabase
// (table editor or SQL), the app never writes to them, it just mirrors
// whatever rows exist remotely. Ids are shared between local and Supabase.

async function pullLookupTable(
  tableName: "payment_methods" | "customer_types" | "credit_statuses",
  dexieTable: typeof db.payment_methods | typeof db.customer_types | typeof db.credit_statuses,
): Promise<void> {
  const { data, error } = await supabase.from(tableName).select("*")
  if (error) {
    console.error(`Failed to sync ${tableName}:`, error)
    return // never touch local data on a failed fetch
  }
  if (!data) return

  const remoteIds = new Set(data.map((row) => row.id))

  await db.transaction("rw", dexieTable, async () => {
    await (dexieTable as typeof db.payment_methods).bulkPut(
      data.map((row) => ({
        id: row.id,
        description: row.description,
        created_at: row.created_at ? new Date(row.created_at) : new Date(),
      })),
    )

    const localIds = await dexieTable.toCollection().primaryKeys()
    const staleIds = localIds.filter((id) => !remoteIds.has(id as number))
    if (staleIds.length > 0) {
      await (dexieTable as typeof db.payment_methods).bulkDelete(staleIds)
    }
  })
}

export async function syncReferenceTables(): Promise<void> {
  await pullLookupTable("payment_methods", db.payment_methods)
  await pullLookupTable("customer_types", db.customer_types)
  await pullLookupTable("credit_statuses", db.credit_statuses)
}


export async function syncSuppliersFromSupabase(): Promise<void> {
  const { data, error } = await supabase
    .from("suppliers")
    .select("id, name, contact_number, address, created_at")

  if (error) {
    console.error("Failed to sync suppliers:", error)
    return // never touch local data on a failed fetch
  }

  if (!data) return

  const remoteIds = new Set(data.map((s) => s.id))

  await db.transaction("rw", db.suppliers, async () => {
    // Upsert by id — updates existing rows, inserts new ones,
    // never wipes rows we simply didn't get in this response.
    await db.suppliers.bulkPut(
      data.map((s) => ({
        id: s.id,
        name: s.name,
        contact_number: s.contact_number ?? "",
        address: s.address ?? "",
        created_at: s.created_at ? new Date(s.created_at) : new Date(),
      }))
    )

    // Only remove local suppliers confirmed gone remotely —
    // safe here because we only reach this point on a successful,
    // non-null fetch.
    const localIds = await db.suppliers.toCollection().primaryKeys()
    const staleIds = localIds.filter((id) => !remoteIds.has(id as number))
    if (staleIds.length > 0) {
      await db.suppliers.bulkDelete(staleIds)
    }
  })
}

async function pushPriceHistory(): Promise<void> {
  const rows = await db.price_history.filter((r) => r.synced !== true).toArray()
  for (const row of rows) {
    const parentVariant = await db.rice_type_variants.get(row.product_variant_id)
    if (!parentVariant?.supabase_id) continue // parent not synced yet, retry next round

    const { data, error } = await supabase
      .from("price_history")
      .insert({
        product_variant_id: parentVariant.supabase_id,
        old_price: row.old_price,
        new_price: row.new_price,
        changed_by_user_id: row.change_by_user_id,
      })
      .select("id")
      .single()

    if (error || !data) {
      console.error("Failed to push price_history", row.id, error)
      continue
    }

    await db.price_history.update(row.id!, {
      supabase_id: data.id,
      synced: true,
    })
  }
}

async function pullPriceHistory(): Promise<void> {
  const { data, error } = await supabase.from("price_history").select("*")
  if (error || !data) return

  for (const remote of data) {
    const parentVariant = await db.rice_type_variants
      .where("supabase_id")
      .equals(remote.product_variant_id)
      .first()
    if (!parentVariant) continue

    const existing = await db.price_history.where("supabase_id").equals(remote.id).first()
    const payload: PriceHistory = {
      supabase_id: remote.id,
      product_variant_id: parentVariant.id!,
      old_price: remote.old_price,
      new_price: remote.new_price,
      change_by_user_id: remote.changed_by_user_id,
      created_at: remote.created_at ? new Date(remote.created_at) : new Date(),
      synced: true,
    }
    if (existing) {
      await db.price_history.update(existing.id!, payload)
    } else {
      await db.price_history.add(payload)
    }
  }
}