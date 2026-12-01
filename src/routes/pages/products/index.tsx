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
import { db, type PurchaseOrder, type RiceType, type RiceTypeVariant } from "@/db/db"
import { useLiveQuery } from "dexie-react-hooks"
import { formatCurrency } from "@/lib/format"
import { isSpecialRice } from "@/hooks/use-inventory"
import { toast } from "sonner"
import { updateVariantPrice } from "@/services/products.service"
import { getErrorMessage } from '@/lib/errors'
import { CostPriceInfo } from "@/components/shared/cost-price-info"
import {
  costPerKgOf,
  latestPurchaseByRiceType,
  stockCostRange,
  stockLotsOf,
  type StockLot,
} from "@/lib/pricing"

export const Route = createFileRoute('/pages/products/')({
  component: ProductsPage,
})

// ─── Types ────────────────────────────────────────────────────────────────────

interface RiceTypeWithVariants extends RiceType {
  variants: RiceTypeVariant[]
  latestPurchase?: PurchaseOrder
  latestCostPerKg: number | null
  stockCostRange: { min: number; max: number } | null
  stockLots: StockLot[]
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
  costPerKg,
  onSave,
}: {
  variant: RiceTypeVariant
  baseKgPrice: number | null
  isAutoComputed: boolean
  costPerKg: number | null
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
    // Live preview: what we'd earn (or lose) at the price being typed
    const draftNum = parseFloat(draft)
    const draftValid = Number.isFinite(draftNum) && draftNum > 0
    const profitPerPack =
      draftValid && costPerKg !== null ? draftNum - costPerKg * variant.weight_kg : null
    const perKgProfit =
      profitPerPack !== null ? profitPerPack / variant.weight_kg : null
    const signed = (n: number) => `${n < 0 ? "-" : "+"}${formatCurrency(Math.abs(n))}`
    const tone =
      perKgProfit === null
        ? ""
        : perKgProfit < 0
        ? "text-red-600"
        : perKgProfit < 1
        ? "text-amber-700 dark:text-amber-400"
        : "text-emerald-700 dark:text-emerald-400"

    return (
      <div className="flex flex-col items-end gap-1">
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
      {profitPerPack !== null && perKgProfit !== null && (
        <p className={`text-[10px] text-right leading-snug ${tone}`}>
          {variant.weight_kg === 1 ? (
            <>
              {signed(perKgProfit)}/kg · {signed(perKgProfit * 25)} half sack ·{" "}
              {signed(perKgProfit * 50)} sack
            </>
          ) : (
            <>{signed(profitPerPack)} per {variant.weight_kg} kg pack</>
          )}
        </p>
      )}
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
        {formatCurrency(displayPrice)}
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
                costPerKg={riceType.latestCostPerKg}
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

        <CostPriceInfo
          title={riceType.name}
          latestPurchase={riceType.latestPurchase}
          latestCostPerKg={riceType.latestCostPerKg}
          stockCostRange={riceType.stockCostRange}
          stockLots={riceType.stockLots}
          variants={riceType.variants}
          special={false}
          onApply={onPriceSave}
        />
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
                costPerKg={riceType.latestCostPerKg}
                onSave={onPriceSave}
              />
            </div>
          ))}
        </div>

        <CostPriceInfo
          title={riceType.name}
          latestPurchase={riceType.latestPurchase}
          latestCostPerKg={riceType.latestCostPerKg}
          stockCostRange={riceType.stockCostRange}
          stockLots={riceType.stockLots}
          variants={riceType.variants}
          special
          onApply={onPriceSave}
        />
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
  const purchaseOrders = useLiveQuery(() => db.purchase_orders.toArray(), [])
  const batches = useLiveQuery(() => db.inventory_batches.toArray(), [])

  // Combine
  const combined: RiceTypeWithVariants[] = React.useMemo(() => {
    if (!riceTypes || !variants) return []
    const pos = purchaseOrders ?? []
    const poById = new Map(pos.map((po) => [po.id!, po]))
    const latestByType = latestPurchaseByRiceType(pos)

    return riceTypes.map((rt) => {
      const latestPurchase = latestByType.get(rt.id!)
      return {
        ...rt,
        variants: variants.filter((v) => v.rice_type_id === rt.id),
        latestPurchase,
        latestCostPerKg: latestPurchase ? costPerKgOf(latestPurchase) : null,
        stockCostRange: stockCostRange(
          (batches ?? []).filter((b) => b.rice_type_id === rt.id),
          poById,
        ),
        stockLots: stockLotsOf(
          (batches ?? []).filter((b) => b.rice_type_id === rt.id),
          poById,
        ),
      }
    })
  }, [riceTypes, variants, purchaseOrders, batches])

  const regularRice = combined.filter((rt) => !isSpecialRice(rt.variants))
  const specialRice = combined.filter((rt) => isSpecialRice(rt.variants))

  async function handlePriceSave(variantId: number, newPrice: number) {
    const variant = variants?.find((v) => v.id === variantId)
    if (!variant) return

    try {
      await updateVariantPrice(variant, newPrice)
      toast.success("Price updated")
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  const isLoading =
    riceTypes === undefined ||
    variants === undefined ||
    purchaseOrders === undefined ||
    batches === undefined

  return (
    <div className="flex flex-col gap-6 pb-8">

      {/* Header */}
      <div className="flex items-center justify-between mt-4">
        <div>
          <h1 className="text-xl font-bold text-foreground leading-none">Products</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Tap a price to edit · bundle prices auto-compute from per-kg rate · tap a suggestion to apply it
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