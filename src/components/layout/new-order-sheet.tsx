"use client"

import * as React from "react"
import { Plus, ShoppingCart, Package, Hash, User, Tag } from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { db } from "@/db/db"
import { useLiveQuery } from "dexie-react-hooks"
import { createSale } from "@/services/sales.service"
import { syncAll } from "@/sync/services/sync.service"
import { toast } from "sonner"
import { getErrorMessage } from "@/lib/errors"
import { useNewOrder } from "@/context/new-order-context"
import { formatCurrency } from "@/lib/format"
import { costPerKgOf, latestPurchaseByRiceType } from "@/lib/pricing"

function getVariantLabel(weightKg: number) {
  if (weightKg === 1) return "Per kg"
  if (weightKg === 5) return "5 kg pack"
  if (weightKg === 10) return "10 kg pack"
  if (weightKg === 25) return "Half sack (25 kg)"
  if (weightKg === 50) return "1 sack (50 kg)"
  return `${weightKg} kg`
}

function getUnitLabel(weightKg: number) {
  return weightKg === 1 ? "kg" : "pack(s)"
}

export function NewOrderSheet() {
  const { open, setOpen } = useNewOrder()
  const [selectedRiceTypeId, setSelectedRiceTypeId] = React.useState("")
  const [selectedVariantId, setSelectedVariantId] = React.useState("")
  const [qty, setQty] = React.useState("")
  const [customerName, setCustomerName] = React.useState("")
  const [finalPrice, setFinalPrice] = React.useState("") // optional agreed price for this sale only
  const [saving, setSaving] = React.useState(false)

  const riceTypes = useLiveQuery(
    () => db.rice_types.filter((rt) => rt.is_active).toArray(),
    [],
  )
  const variants = useLiveQuery(() => db.rice_type_variants.toArray(), [])
  const purchaseOrders = useLiveQuery(() => db.purchase_orders.toArray(), [])
  const isLoading = riceTypes === undefined || variants === undefined

  const riceTypeOptions = React.useMemo(() => {
    if (!riceTypes || !variants) return []
    return riceTypes.filter((rt) =>
      variants.some((v) => v.rice_type_id === rt.id && v.selling_price > 0),
    )
  }, [riceTypes, variants])

  const packOptions = React.useMemo(() => {
    if (!variants || !selectedRiceTypeId) return []
    return variants
      .filter(
        (v) =>
          String(v.rice_type_id) === selectedRiceTypeId && v.selling_price > 0,
      )
      .map((v) => ({
        variantId: v.id!,
        weightKg: v.weight_kg,
        price: v.selling_price,
        label: getVariantLabel(v.weight_kg),
      }))
      .sort((a, b) => a.weightKg - b.weightKg)
  }, [variants, selectedRiceTypeId])

  const selectedRiceType = riceTypeOptions.find(
    (rt) => String(rt.id) === selectedRiceTypeId,
  )
  const selected = packOptions.find((o) => String(o.variantId) === selectedVariantId)
  const price = selected?.price ?? 0
  const isPerKg = selected?.weightKg === 1
  const total = Math.round(price * Number(qty || 0) * 100) / 100

  // Optional agreed price (a discount for this sale only; the product's listed price is unchanged)
  const finalPriceNum = parseFloat(finalPrice)
  const hasOverride = finalPrice !== "" && Number.isFinite(finalPriceNum) && finalPriceNum > 0
  const chargeTotal = hasOverride ? Math.round(finalPriceNum * 100) / 100 : total
  const adjustment = Math.round((chargeTotal - total) * 100) / 100 // negative = discount

  // Rough cost of what's being sold, from the latest purchase, to warn about selling at a loss
  const latestCostPerKg = React.useMemo(() => {
    if (!purchaseOrders || !selectedRiceTypeId) return null
    const po = latestPurchaseByRiceType(purchaseOrders).get(Number(selectedRiceTypeId))
    return po ? costPerKgOf(po) : null
  }, [purchaseOrders, selectedRiceTypeId])
  const estimatedCost =
    latestCostPerKg !== null && selected
      ? latestCostPerKg * selected.weightKg * Number(qty || 0)
      : null
  const belowCost = hasOverride && estimatedCost !== null && chargeTotal < estimatedCost

  function handleRiceTypeChange(value: string) {
    setSelectedRiceTypeId(value)
    setSelectedVariantId("")
    setFinalPrice("")
  }

  function handleVariantChange(value: string) {
    setSelectedVariantId(value)
    setFinalPrice("")
  }

  function handleQtyChange(value: string) {
    setQty(value)
    setFinalPrice("") // the agreed price was for the old amount
  }

  function resetForm() {
    setSelectedRiceTypeId("")
    setSelectedVariantId("")
    setQty("")
    setCustomerName("")
    setFinalPrice("")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selected || !selectedRiceType) return

    const quantity = Number(qty)
    if (!Number.isFinite(quantity) || quantity <= 0) {
      toast.error("Enter a quantity greater than 0")
      return
    }
    // Per-kg sales can be fractional (0.25, 0.5, 0.75...). Packs/sacks stay whole.
    if (!isPerKg && !Number.isInteger(quantity)) {
      toast.error("Packs and sacks must be whole numbers")
      return
    }

    if (finalPrice !== "" && !hasOverride) {
      toast.error("The agreed price must be more than 0")
      return
    }

    setSaving(true)
    try {
      await createSale({
        variantId: selected.variantId,
        riceTypeId: selectedRiceType.id!,
        weightKg: selected.weightKg,
        quantity,
        unitPrice: selected.price,
        totalOverride: hasOverride ? chargeTotal : undefined,
        customerName: customerName.trim() || undefined,
      })

      toast.success("Order recorded")
      setOpen(false)
      resetForm()

      syncAll()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-50 size-14 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
        aria-label="New Order"
      >
        <Plus className="size-6" />
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          className="rounded-t-2xl px-4 pb-8 pt-4 max-h-[85dvh] overflow-y-auto"
        >
          <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-muted" />

          <SheetHeader className="mb-1 text-left">
            <SheetTitle className="flex items-center gap-2 text-lg">
              <ShoppingCart className="size-5 text-primary" />
              New Sale
            </SheetTitle>
            <SheetDescription className="text-xs">
              Fill in the details to record a new sales order.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Package className="size-3.5" /> Rice Variant
              </Label>
              <div className="flex gap-2">
                <Select
                  onValueChange={handleRiceTypeChange}
                  value={selectedRiceTypeId}
                  required
                  disabled={isLoading || riceTypeOptions.length === 0}
                >
                  <SelectTrigger className="flex-1">
                    <SelectValue
                      placeholder={
                        isLoading
                          ? "Loading…"
                          : riceTypeOptions.length === 0
                          ? "No priced products"
                          : "Select rice"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {riceTypeOptions.map((rt) => (
                      <SelectItem key={rt.id} value={String(rt.id)}>
                        {rt.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  onValueChange={handleVariantChange}
                  value={selectedVariantId}
                  required
                  disabled={!selectedRiceTypeId || packOptions.length === 0}
                >
                  <SelectTrigger className="w-[136px] shrink-0">
                    <SelectValue placeholder="Pack" />
                  </SelectTrigger>
                  <SelectContent>
                    {packOptions.map((o) => (
                      <SelectItem key={o.variantId} value={String(o.variantId)}>
                        <div className="flex flex-col">
                          <span>{o.label}</span>
                          <span className="text-muted-foreground text-[11px]">
                            ₱{o.price.toLocaleString()}
                            {o.weightKg === 1 ? "/kg" : ""}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {!isLoading && riceTypeOptions.length === 0 && (
                <p className="text-[11px] text-amber-600">
                  No products with a set price yet — add pricing in Products first.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Hash className="size-3.5" />
                Quantity{selected ? ` (${getUnitLabel(selected.weightKg)})` : ""}
              </Label>
              <Input
                type="number"
                inputMode={isPerKg ? "decimal" : "numeric"}
                min={isPerKg ? 0.01 : 1}
                step={isPerKg ? "any" : 1}
                placeholder={isPerKg ? "e.g. 0.5" : "e.g. 5"}
                value={qty}
                onChange={(e) => handleQtyChange(e.target.value)}
                disabled={!selected}
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <User className="size-3.5" />
                Customer Name <span className="text-muted-foreground/60">(optional)</span>
              </Label>
              <Input
                placeholder="e.g. Aling Nena"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>

            {total > 0 && (
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Tag className="size-3.5" />
                  Agreed price <span className="text-muted-foreground/60">(optional, for discounts)</span>
                </Label>
                <Input
                  type="number"
                  inputMode="decimal"
                  min={0.01}
                  step="any"
                  placeholder={`Leave empty to charge ${formatCurrency(total)}`}
                  value={finalPrice}
                  onChange={(e) => setFinalPrice(e.target.value)}
                />
                {belowCost && estimatedCost !== null && (
                  <p className="text-[11px] text-red-600">
                    Below your latest cost ({formatCurrency(estimatedCost)}). You'd lose{" "}
                    {formatCurrency(estimatedCost - chargeTotal)} on this sale.
                  </p>
                )}
              </div>
            )}

            {total > 0 && (
              <div className="rounded-xl bg-muted px-4 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Total</span>
                  <span className="text-lg font-bold text-foreground">
                    {formatCurrency(chargeTotal)}
                  </span>
                </div>
                {hasOverride && adjustment !== 0 && (
                  <p className="mt-1 text-right text-[11px] text-muted-foreground">
                    Listed {formatCurrency(total)} ·{" "}
                    <span className={adjustment < 0 ? "font-semibold text-emerald-600" : "font-semibold text-amber-600"}>
                      {adjustment < 0
                        ? `${formatCurrency(Math.abs(adjustment))} off`
                        : `${formatCurrency(adjustment)} extra`}
                    </span>
                  </p>
                )}
              </div>
            )}

            <div className="flex gap-2 mt-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1"
                disabled={!selected || !qty || saving}
              >
                {saving ? "Saving…" : "Confirm Order"}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </>
  )
}