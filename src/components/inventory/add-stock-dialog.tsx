import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { addStock } from "@/services/inventory.service"
import { isSpecialRice } from "@/hooks/use-inventory"
import type { RiceTypeWithInventory } from "@/hooks/use-inventory"
import type { Supplier } from "@/db/db"
import { toast } from "sonner"
import { getErrorMessage } from "@/lib/errors"
import { StockDeliveryFields } from "./stock-delivery-fields"
import { formatCurrency } from "@/lib/format"
import { MARKUP_OPTIONS, suggestPricePerKg } from "@/lib/pricing"

interface AddStockDialogProps {
  riceType: RiceTypeWithInventory | null
  open: boolean
  onClose: () => void
  suppliers: Supplier[]
}

export function AddStockDialog({
  riceType,
  open,
  onClose,
  suppliers,
}: AddStockDialogProps) {
  const [supplierId, setSupplierId] = React.useState("")
  const [sackCount, setSackCount] = React.useState("")
  const [sackWeight, setSackWeight] = React.useState<"5" | "10" | "25" | "50">("50")
  const [costPerSack, setCostPerSack] = React.useState("")
  const [saving, setSaving] = React.useState(false)

  const isSpecial = riceType ? isSpecialRice(riceType.variants) : false
  const weightOptions = isSpecial ? (["5", "10"] as const) : (["25", "50"] as const)

  // Keep the default sack weight in sync with whichever rice type is being
  // restocked. Adjusted during render (not in a useEffect) per React's
  // guidance for syncing state to a changed prop — avoids an extra render pass.
  const [syncedRiceTypeId, setSyncedRiceTypeId] = React.useState<number | undefined>(undefined)
  if (riceType && riceType.id !== syncedRiceTypeId) {
    setSyncedRiceTypeId(riceType.id)
    setSackWeight(isSpecial ? "5" : "50")
  }

  // Compare this delivery's cost with the last purchase, so a price change is obvious.
  const newCostPerKg =
    parseFloat(costPerSack) > 0 && parseInt(sackWeight) > 0
      ? parseFloat(costPerSack) / parseInt(sackWeight)
      : null
  const lastCostPerKg = riceType?.latestCostPerKg ?? null
  const costDiffPerKg =
    newCostPerKg !== null && lastCostPerKg !== null ? newCostPerKg - lastCostPerKg : null

  function reset() {
    setSupplierId("")
    setSackCount("")
    setSackWeight("50")
    setCostPerSack("")
    setSyncedRiceTypeId(undefined)
  }

  function handleClose() {
    reset()
    onClose()
  }

  async function handleSave() {
    if (!riceType?.id) return
    const qty = parseInt(sackCount)
    const weight = parseInt(sackWeight)
    const cps = parseFloat(costPerSack)

    if (!supplierId || isNaN(qty) || isNaN(cps)) return

    setSaving(true)
    try {
      await addStock({
        riceTypeId: riceType.id,
        supplierId: parseInt(supplierId),
        sackCount: qty,
        sackWeight: weight,
        costPerSack: cps,
        isSpecial,
      })
      toast.success("Stock added")
      handleClose()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose() }}>
      <DialogContent className="max-w-sm rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-base">Add Stock</DialogTitle>
        </DialogHeader>

        {riceType && (
          <div className="flex flex-col gap-4 py-2">
            <div className="bg-muted/50 rounded-lg px-3 py-2">
              <p className="text-xs text-muted-foreground">Restocking</p>
              <p className="text-sm font-semibold">{riceType.name}</p>
            </div>

            <StockDeliveryFields
              suppliers={suppliers}
              supplierId={supplierId}
              onSupplierChange={setSupplierId}
              weightOptions={weightOptions}
              sackWeight={sackWeight}
              onSackWeightChange={(v) => setSackWeight(v as "5" | "10" | "25" | "50")}
              sackCount={sackCount}
              onSackCountChange={setSackCount}
              cost={costPerSack}
              onCostChange={setCostPerSack}
              costMode="perSack"
            />

            {newCostPerKg !== null && lastCostPerKg !== null && costDiffPerKg !== null && (
              <div className="rounded-lg border bg-muted/40 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                {Math.abs(costDiffPerKg) < 0.005 ? (
                  <>Same cost as the last purchase ({formatCurrency(lastCostPerKg)}/kg).</>
                ) : (
                  <>
                    Last purchase: {formatCurrency(lastCostPerKg)}/kg. This one:{" "}
                    {formatCurrency(newCostPerKg)}/kg (
                    <span
                      className={
                        costDiffPerKg > 0
                          ? "font-semibold text-red-600"
                          : "font-semibold text-emerald-600"
                      }
                    >
                      {costDiffPerKg > 0 ? "+" : "-"}
                      {formatCurrency(Math.abs(costDiffPerKg))}/kg
                    </span>
                    ).
                  </>
                )}
                {!isSpecial && (
                  <>
                    {" "}
                    Suggested selling price:{" "}
                    {MARKUP_OPTIONS.map((m) => formatCurrency(suggestPricePerKg(newCostPerKg, m))).join(
                      " to ",
                    )}
                    /kg.
                  </>
                )}
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={handleClose} className="flex-1">
            Cancel
          </Button>
          <Button
            size="sm"
            className="flex-1"
            disabled={!supplierId || !sackCount || !costPerSack || saving}
            onClick={handleSave}
          >
            {saving ? "Saving…" : "Confirm Restock"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}