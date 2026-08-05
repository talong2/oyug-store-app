import { db } from "@/db/db"
import type { RiceType, RiceTypeVariant, InventoryBatch, Supplier } from "@/db/db"

export type { RiceType, RiceTypeVariant, InventoryBatch, Supplier }

export async function getAllRiceTypes(): Promise<RiceType[]> {
  return db.rice_types.toArray()
}

export async function getAllVariants(): Promise<RiceTypeVariant[]> {
  return db.rice_type_variants.toArray()
}

export async function getAllBatches(): Promise<InventoryBatch[]> {
  return db.inventory_batches.toArray()
}

export async function getAllSuppliers(): Promise<Supplier[]> {
  return db.suppliers.toArray()
}