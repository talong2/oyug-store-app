"use client"

import { createFileRoute } from '@tanstack/react-router'
import * as React from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Package,
  Pencil,
  Check,
  X,
  Plus,
  AlertTriangle,
  Sparkles,
} from "lucide-react"
import { db, type RiceType, type RiceTypeVariant } from "@/db/db"
import { useLiveQuery } from "dexie-react-hooks"

export const Route = createFileRoute('/pages/products/')({
  component: ProductsPage,
})

// ─── Types ────────────────────────────────────────────────────────────────────

interface RiceTypeWithVariants extends RiceType {
  variants: RiceTypeVariant[]
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatPrice(price: number) {
  return `₱${price.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

// Regular rice: weight_kg = 1, 25, 50 (is_sack = false/true)
// Special rice: weight_kg = 5, 10 (fixed price per pack)
function isSpecialRice(variants: RiceTypeVariant[]) {
  return variants.some((v) => v.weight_kg === 5 || v.weight_kg === 10)
}

function getVariantLabel(v: RiceTypeVariant) {
  if (v.weight_kg === 1) return "Per kg"
  if (v.weight_kg === 5) return "5 kg pack"
  if (v.weight_kg === 10) return "10 kg pack"
  if (v.weight_kg === 25) return "Half sack (25 kg)"
  if (v.weight_kg === 50) return "1 sack (50 kg)"
  return `${v.weight_kg} kg`
}

// ─── Inline Price Edit ────────────────────────────────────────────────────────

function PriceCell({
  variant,
  baseKgPrice,
  isAutoComputed,
  onSave,
}: {
  variant: RiceTypeVariant
  baseKgPrice: number | null
  isAutoComputed: boolean
  onSave: (variantId: number, newPrice: number) => Promise<void>
}) {
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState("")
  const [saving, setSaving] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)

  const displayPrice = isAutoComputed && baseKgPrice !== null
    ? baseKgPrice * variant.weight_kg
    : variant.selling_price

  function startEdit() {
    if (isAutoComputed) return
    setDraft(String(variant.selling_price))
    setEditing(true)
    setTimeout(() => inputRef.current?.select(), 0)
  }

  async function commit() {
    const val = parseFloat(draft)
    if (isNaN(val) || val <= 0) { cancel(); return }
    setSaving(true)
    await onSave(variant.id!, val)
    setSaving(false)
    setEditing(false)
  }

  function cancel() {
    setEditing(false)
    setDraft("")
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === "Enter") commit()
    if (e.key === "Escape") cancel()
  }

  if (editing) {
    return (
      <div className="flex items-center gap-1">
        <span className="text-muted-foreground text-sm">₱</span>
        <Input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKey}
          className="h-7 w-24 text-sm px-2 py-0"
          type="number"
          min={0}
          step={0.5}
        />
        <button
          onClick={commit}
          disabled={saving}
          className="text-emerald-600 hover:text-emerald-700 transition-colors"
        >
          <Check className="size-4" />
        </button>
        <button onClick={cancel} className="text-muted-foreground hover:text-destructive transition-colors">
          <X className="size-4" />
        </button>
      </div>
    )
  }

  return (
    <button
      onClick={startEdit}
      disabled={isAutoComputed}
      className={`group flex items-center gap-1.5 text-left ${isAutoComputed ? "cursor-default" : "cursor-pointer"}`}
    >
      <span className={`text-sm font-semibold ${isAutoComputed ? "text-muted-foreground" : "text-foreground"}`}>
        {formatPrice(displayPrice)}
      </span>
      {!isAutoComputed && (
        <Pencil className="size-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
      )}
      {isAutoComputed && (
        <span className="text-[10px] text-muted-foreground/60 italic">auto</span>
      )}
    </button>
  )
}

// ─── Regular Rice Card ────────────────────────────────────────────────────────

function RegularRiceCard({
  riceType,
  onPriceSave,
}: {
  riceType: RiceTypeWithVariants
  onPriceSave: (variantId: number, newPrice: number) => Promise<void>
}) {
  const perKgVariant = riceType.variants.find((v) => v.weight_kg === 1)
  const halfSackVariant = riceType.variants.find((v) => v.weight_kg === 25)
  const fullSackVariant = riceType.variants.find((v) => v.weight_kg === 50)
  const baseKgPrice = perKgVariant?.selling_price ?? null

  const rows = [
    { variant: perKgVariant, isAutoComputed: false },
    { variant: halfSackVariant, isAutoComputed: true },
    { variant: fullSackVariant, isAutoComputed: true },
  ].filter((r) => r.variant !== undefined) as { variant: RiceTypeVariant; isAutoComputed: boolean }[]

  return (
    <Card className="rounded-xl shadow-sm overflow-hidden">
      <CardHeader className="px-4 py-3 pb-2 flex flex-row items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <div className="size-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
            <Package className="size-4 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground leading-tight">{riceType.name}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{riceType.description || "Regular rice"}</p>
          </div>
        </div>
        <Badge
          variant={riceType.is_active ? "default" : "secondary"}
          className="text-[10px] shrink-0"
        >
          {riceType.is_active ? "Active" : "Inactive"}
        </Badge>
      </CardHeader>

      <CardContent className="px-4 pb-4 pt-1">
        <div className="divide-y divide-border rounded-lg border overflow-hidden">
          {rows.map(({ variant, isAutoComputed }) => (
            <div key={variant.id} className="flex items-center justify-between px-3 py-2.5 bg-card hover:bg-muted/40 transition-colors">
              <div>
                <p className="text-xs font-medium text-foreground">{getVariantLabel(variant)}</p>
                {isAutoComputed && (
                  <p className="text-[10px] text-muted-foreground">₱/kg × {variant.weight_kg}</p>
                )}
              </div>
              <PriceCell
                variant={variant}
                baseKgPrice={baseKgPrice}
                isAutoComputed={isAutoComputed}
                onSave={onPriceSave}
              />
            </div>
          ))}
        </div>

        {!perKgVariant && (
          <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
            <AlertTriangle className="size-3" /> No per-kg price set yet
          </p>
        )}
      </CardContent>
    </Card>
  )
}

// ─── Special Rice Card ────────────────────────────────────────────────────────

function SpecialRiceCard({
  riceType,
  onPriceSave,
}: {
  riceType: RiceTypeWithVariants
  onPriceSave: (variantId: number, newPrice: number) => Promise<void>
}) {
  const fiveKgVariant = riceType.variants.find((v) => v.weight_kg === 5)
  const tenKgVariant = riceType.variants.find((v) => v.weight_kg === 10)

  const rows = [fiveKgVariant, tenKgVariant].filter(Boolean) as RiceTypeVariant[]

  return (
    <Card className="rounded-xl shadow-sm overflow-hidden border-amber-200 dark:border-amber-800/50">
      <CardHeader className="px-4 py-3 pb-2 flex flex-row items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <div className="size-9 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0 mt-0.5">
            <Sparkles className="size-4 text-amber-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground leading-tight">{riceType.name}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{riceType.description || "Special rice"}</p>
          </div>
        </div>
        <Badge
          variant={riceType.is_active ? "default" : "secondary"}
          className="text-[10px] shrink-0 bg-amber-500 hover:bg-amber-500"
        >
          Special
        </Badge>
      </CardHeader>

      <CardContent className="px-4 pb-4 pt-1">
        <div className="divide-y divide-border rounded-lg border overflow-hidden">
          {rows.map((variant) => (
            <div key={variant.id} className="flex items-center justify-between px-3 py-2.5 bg-card hover:bg-muted/40 transition-colors">
              <div>
                <p className="text-xs font-medium text-foreground">{getVariantLabel(variant)}</p>
                <p className="text-[10px] text-muted-foreground">Fixed pack price</p>
              </div>
              <PriceCell
                variant={variant}
                baseKgPrice={null}
                isAutoComputed={false}
                onSave={onPriceSave}
              />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Empty State ──────────────────────────────────────────────────────────────

function EmptyState({ label }: { label: string }) {
  return (
    <div className="col-span-full flex flex-col items-center gap-2 py-12 text-center">
      <div className="size-12 rounded-full bg-muted flex items-center justify-center">
        <Package className="size-5 text-muted-foreground" />
      </div>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

function ProductsPage() {
  // Live query from Dexie
  const riceTypes = useLiveQuery(() => db.rice_types.toArray(), [])
  const variants = useLiveQuery(() => db.rice_type_variants.toArray(), [])

  // Combine
  const combined: RiceTypeWithVariants[] = React.useMemo(() => {
    if (!riceTypes || !variants) return []
    return riceTypes.map((rt) => ({
      ...rt,
      variants: variants.filter((v) => v.rice_type_id === rt.id),
    }))
  }, [riceTypes, variants])

  const regularRice = combined.filter((rt) => !isSpecialRice(rt.variants))
  const specialRice = combined.filter((rt) => isSpecialRice(rt.variants))

  async function handlePriceSave(variantId: number, newPrice: number) {
    const variant = variants?.find((v) => v.id === variantId)
    if (!variant) return

    // If this is the per-kg variant, also auto-update computed variants
    await db.transaction("rw", db.rice_type_variants, db.price_history, async () => {
      // Save price history
      await db.price_history.add({
        product_variant_id: variantId,
        old_price: variant.selling_price,
        new_price: newPrice,
        change_by_user_id: 1, // replace with actual user id
        created_at: new Date(),
      })

      // Update this variant
      await db.rice_type_variants.update(variantId, { selling_price: newPrice })

      // If per-kg, cascade to 25kg and 50kg variants
      if (variant.weight_kg === 1) {
        const siblingVariants = variants?.filter(
          (v) => v.rice_type_id === variant.rice_type_id && (v.weight_kg === 25 || v.weight_kg === 50)
        ) ?? []
        for (const sibling of siblingVariants) {
          await db.rice_type_variants.update(sibling.id!, {
            selling_price: newPrice * sibling.weight_kg,
          })
        }
      }
    })
  }

  const isLoading = riceTypes === undefined || variants === undefined

  return (
    <div className="flex flex-col gap-6 pb-8">

      {/* Header */}
      <div className="flex items-center justify-between mt-4">
        <div>
          <h1 className="text-xl font-bold text-foreground leading-none">Products</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Tap a price to edit · bundle prices auto-compute from per-kg rate
          </p>
        </div>
        <Button size="sm" className="gap-1.5 h-8 text-xs rounded-lg">
          <Plus className="size-3.5" />
          Add Product
        </Button>
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground text-center py-12">Loading products…</div>
      ) : (
        <>
          {/* Regular Rice Section */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <h2 className="text-[15px] font-semibold text-secondary-foreground">Regular Rice</h2>
              <Badge variant="secondary" className="text-[10px]">{regularRice.length}</Badge>
            </div>

            {regularRice.length === 0 ? (
              <EmptyState label="No regular rice products yet." />
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {regularRice.map((rt) => (
                  <RegularRiceCard key={rt.id} riceType={rt} onPriceSave={handlePriceSave} />
                ))}
              </div>
            )}
          </section>

          {/* Special Rice Section */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <h2 className="text-[15px] font-semibold text-secondary-foreground">Special Rice</h2>
              <Badge variant="secondary" className="text-[10px] bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                {specialRice.length}
              </Badge>
              <span className="text-[10px] text-muted-foreground">Fixed pack prices</span>
            </div>

            {specialRice.length === 0 ? (
              <EmptyState label="No special rice products yet." />
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {specialRice.map((rt) => (
                  <SpecialRiceCard key={rt.id} riceType={rt} onPriceSave={handlePriceSave} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}