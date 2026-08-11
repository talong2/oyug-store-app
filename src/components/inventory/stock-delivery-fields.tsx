// components/inventory/stock-delivery-fields.tsx
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { Supplier } from "@/db/db"
import { formatCurrency } from "@/lib/format"

interface StockDeliveryFieldsProps {
  suppliers: Supplier[]
  supplierId: string
  onSupplierChange: (v: string) => void
  weightOptions: readonly string[]
  sackWeight: string
  onSackWeightChange: (v: string) => void
  sackCount: string
  onSackCountChange: (v: string) => void
  cost: string
  onCostChange: (v: string) => void
  costMode: "perKg" | "perSack"
}

export function StockDeliveryFields({
  suppliers,
  supplierId,
  onSupplierChange,
  weightOptions,
  sackWeight,
  onSackWeightChange,
  sackCount,
  onSackCountChange,
  cost,
  onCostChange,
  costMode,
}: StockDeliveryFieldsProps) {
  const totalKg = parseInt(sackCount || "0") * parseInt(sackWeight || "0")
  const totalCost =
    costMode === "perKg"
      ? totalKg * parseFloat(cost || "0")
      : parseInt(sackCount || "0") * parseFloat(cost || "0")
  const showSummary = sackCount !== "" && cost !== ""

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">Supplier</Label>
        <Select value={supplierId} onValueChange={onSupplierChange}>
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
            {weightOptions.map((w) => (
              <button
                key={w}
                onClick={() => onSackWeightChange(w)}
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
            onChange={(e) => onSackCountChange(e.target.value)}
            className="h-9 text-sm"
            min={1}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">
          {costMode === "perKg" ? "Cost per kg" : "Cost per Sack"}{" "}
          <span className="text-muted-foreground">(₱)</span>
        </Label>
        <Input
          type="number"
          placeholder="e.g. 48.00"
          value={cost}
          onChange={(e) => onCostChange(e.target.value)}
          className="h-9 text-sm"
          min={0}
          step={0.5}
        />
      </div>

      {showSummary && (
        <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg px-3 py-2">
          <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
            <span className="font-semibold">{totalKg} kg</span> total ·{" "}
            <span className="font-semibold">{formatCurrency(totalCost)}</span> total cost
          </p>
        </div>
      )}
    </>
  )
}