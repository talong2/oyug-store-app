// src/services/products.service.ts
import { db } from "@/db/db"
import { getSession } from "@/services/auth.service"
import type { RiceTypeVariant } from "@/db/db"

export async function updateVariantPrice(
  variant: RiceTypeVariant,
  newPrice: number,
): Promise<void> {
  const session = await getSession()
  if (!session) throw new Error("Not logged in — cannot record who changed this price.")

  await db.transaction("rw", db.rice_type_variants, db.price_history, async () => {
    await db.price_history.add({
      product_variant_id: variant.id!,
      old_price: variant.selling_price,
      new_price: newPrice,
      change_by_user_id: session.userId,
      created_at: new Date(),
      synced: false,
    })

    await db.rice_type_variants.update(variant.id!, {
      selling_price: newPrice,
      synced: false,   // ← dagdag ito
    })

    // Per-kg price cascades to 25kg/50kg sack variants
    if (variant.weight_kg === 1) {
      const siblings = await db.rice_type_variants
        .where("rice_type_id")
        .equals(variant.rice_type_id)
        .filter((v) => v.weight_kg === 25 || v.weight_kg === 50)
        .toArray()

      for (const sibling of siblings) {
        await db.rice_type_variants.update(sibling.id!, {
          selling_price: newPrice * sibling.weight_kg,
          synced: false,   // ← at dito rin, kasi sibling variants din nagbago
        })
      }
    }
  })
}