import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Package, Sparkles } from "lucide-react"
import { addRiceTypeWithInitialDelivery } from "@/services/inventory.service"
import type { Supplier } from "@/db/db"
import { toast } from "sonner"
import { getErrorMessage } from "@/lib/errors"
import { StockDeliveryFields } from "./stock-delivery-fields"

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
      toast.success(`${name} added to inventory`)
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

            <StockDeliveryFields
              suppliers={suppliers}
              supplierId={supplierId}
              onSupplierChange={setSupplierId}
              weightOptions={isSpecial ? ["5", "10"] : ["25", "50"]}
              sackWeight={sackWeight}
              onSackWeightChange={(v) => setSackWeight(v as typeof sackWeight)}
              sackCount={sackCount}
              onSackCountChange={setSackCount}
              cost={costPerSack}
              onCostChange={setCostPerSack}
              costMode="perSack"
            />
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