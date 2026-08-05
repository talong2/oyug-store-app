import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { addStock } from "@/services/inventory.service"
import type { RiceTypeWithInventory } from "@/hooks/use-inventory"
import type { Supplier } from "@/db/db"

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
  const [sackWeight, setSackWeight] = React.useState<"25" | "50">("50")
  const [costPerKg, setCostPerKg] = React.useState("")
  const [saving, setSaving] = React.useState(false)

  function reset() {
    setSupplierId("")
    setSackCount("")
    setSackWeight("50")
    setCostPerKg("")
  }

  function handleClose() {
    reset()
    onClose()
  }

  async function handleSave() {
    if (!riceType?.id) return
    const qty = parseInt(sackCount)
    const weight = parseInt(sackWeight)
    const cpkg = parseFloat(costPerKg)

    if (!supplierId || isNaN(qty) || isNaN(cpkg)) return

    setSaving(true)
    try {
      await addStock({
        riceTypeId: riceType.id,
        supplierId: parseInt(supplierId),
        sackCount: qty,
        sackWeight: weight,
        costPerKg: cpkg,
      })
      handleClose()
    } finally {
      setSaving(false)
    }
  }

  const totalKg = parseInt(sackCount || "0") * parseInt(sackWeight)
  const totalCost = totalKg * parseFloat(costPerKg || "0")
  const showSummary = sackCount !== "" && costPerKg !== ""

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

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">Supplier</Label>
              <Select value={supplierId} onValueChange={setSupplierId}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="Select supplier" />
                </SelectTrigger>
                <SelectContent>
                  {suppliers.map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs">Sack Weight</Label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(["25", "50"] as const).map((w) => (
                    <button
                      key={w}
                      onClick={() => setSackWeight(w)}
                      className={`h-9 rounded-lg border text-xs font-medium transition-colors ${
                        sackWeight === w
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-border bg-card hover:bg-muted/50"
                      }`}
                    >
                      {w} kg
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs">No. of Sacks</Label>
                <Input
                  type="number"
                  placeholder="e.g. 5"
                  value={sackCount}
                  onChange={(e) => setSackCount(e.target.value)}
                  className="h-9 text-sm"
                  min={1}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">
                Cost per kg <span className="text-muted-foreground">(₱)</span>
              </Label>
              <Input
                type="number"
                placeholder="e.g. 48.00"
                value={costPerKg}
                onChange={(e) => setCostPerKg(e.target.value)}
                className="h-9 text-sm"
                min={0}
                step={0.5}
              />
            </div>

            {showSummary && (
              <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg px-3 py-2">
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                  <span className="font-semibold">{totalKg} kg</span> total ·{" "}
                  <span className="font-semibold">
                    ₱{totalCost.toLocaleString("en-PH", { minimumFractionDigits: 2 })}
                  </span>{" "}
                  total cost
                </p>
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
            disabled={!supplierId || !sackCount || !costPerKg || saving}
            onClick={handleSave}
          >
            {saving ? "Saving…" : "Confirm Restock"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}