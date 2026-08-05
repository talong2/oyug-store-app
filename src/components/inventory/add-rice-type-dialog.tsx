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
import { Package, Sparkles } from "lucide-react"
import { addRiceTypeWithInitialDelivery } from "@/services/inventory.service"
import type { Supplier } from "@/db/db"

interface AddRiceTypeDialogProps {
  open: boolean
  onClose: () => void
  suppliers: Supplier[]
}

export function AddRiceTypeDialog({
  open,
  onClose,
  suppliers,
}: AddRiceTypeDialogProps) {
  const [step, setStep] = React.useState<1 | 2>(1)
  const [saving, setSaving] = React.useState(false)

  const [name, setName] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [isSpecial, setIsSpecial] = React.useState(false)

  const [supplierId, setSupplierId] = React.useState("")
  const [sackCount, setSackCount] = React.useState("")
  const [sackWeight, setSackWeight] = React.useState<"5" | "10" | "25" | "50">("50")
  const [costPerSack, setCostPerSack] = React.useState("")

  function reset() {
    setStep(1)
    setName("")
    setDescription("")
    setIsSpecial(false)
    setSupplierId("")
    setSackCount("")
    setSackWeight("50")
    setCostPerSack("")
  }

  function handleClose() {
    reset()
    onClose()
  }

  async function handleSave() {
    const qty = parseInt(sackCount)
    const weight = parseInt(sackWeight)
    const cost = parseFloat(costPerSack)

    if (!name.trim() || !supplierId || isNaN(qty) || isNaN(cost)) return

    setSaving(true)
    try {
      await addRiceTypeWithInitialDelivery({
        name,
        description,
        isSpecial,
        supplierId: parseInt(supplierId),
        sackCount: qty,
        sackWeight: weight,
        costPerSack: cost,
      })
      handleClose()
    } finally {
      setSaving(false)
    }
  }

  const totalKg = parseInt(sackCount || "0") * parseInt(sackWeight)
  const totalCost = totalKg * parseFloat(costPerSack || "0")
  const showSummary = sackCount !== "" && costPerSack !== ""

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose() }}>
      <DialogContent className="max-w-sm rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-base">
            {step === 1 ? "New Rice Type" : "Initial Delivery"}
          </DialogTitle>
          <div className="flex gap-1.5 mt-1">
            {([1, 2] as const).map((s) => (
              <div
                key={s}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  s <= step ? "bg-primary" : "bg-muted"
                }`}
              />
            ))}
          </div>
        </DialogHeader>

        {step === 1 && (
          <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">Rice Name</Label>
              <Input
                placeholder="e.g. Sinandomeng"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">
                Description{" "}
                <span className="text-muted-foreground">(optional)</span>
              </Label>
              <Input
                placeholder="e.g. Premium white rice"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">Rice Category</Label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { label: "Regular", value: false, Icon: Package, sub: "Sold per kg / sack" },
                    { label: "Special", value: true,  Icon: Sparkles, sub: "Sold per 5kg / 10kg" },
                  ] as const
                ).map(({ label, value, Icon, sub }) => (
                  <button
                    key={label}
                    onClick={() => {
                      setIsSpecial(value)
                      setSackWeight(value ? "5" : "50")
                    }}
                    className={`flex flex-col items-start gap-1 p-3 rounded-lg border text-left transition-colors ${
                      isSpecial === value
                        ? "border-primary bg-primary/5"
                        : "border-border bg-card hover:bg-muted/50"
                    }`}
                  >
                    <Icon
                      className={`size-4 ${
                        isSpecial === value
                          ? "text-primary"
                          : "text-muted-foreground"
                      }`}
                    />
                    <span className="text-xs font-semibold">{label}</span>
                    <span className="text-[10px] text-muted-foreground">{sub}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-4 py-2">
            <div className="bg-muted/50 rounded-lg px-3 py-2">
              <p className="text-xs text-muted-foreground">Adding initial delivery for</p>
              <p className="text-sm font-semibold">{name}</p>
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
                  {(isSpecial ? ["5", "10"] as const : ["25", "50"] as const).map((w) => (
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
                  placeholder="e.g. 10"
                  value={sackCount}
                  onChange={(e) => setSackCount(e.target.value)}
                  className="h-9 text-sm"
                  min={1}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">
                Cost per Sack{" "}
                <span className="text-muted-foreground">(₱)</span>
              </Label>
              <Input
                type="number"
                placeholder="e.g. 2400.00"
                value={costPerSack}
                onChange={(e) => setCostPerSack(e.target.value)}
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

        <DialogFooter className="gap-2 flex-row">
          {step === 2 && (
            <Button variant="outline" size="sm" onClick={() => setStep(1)} className="flex-1">
              Back
            </Button>
          )}
          {step === 1 && (
            <Button
              size="sm"
              className="flex-1"
              disabled={!name.trim()}
              onClick={() => setStep(2)}
            >
              Next — Delivery
            </Button>
          )}
          {step === 2 && (
            <Button
              size="sm"
              className="flex-1"
              disabled={!supplierId || !sackCount || !costPerSack || saving}
              onClick={handleSave}
            >
              {saving ? "Saving…" : "Add to Inventory"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}