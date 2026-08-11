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
import { Textarea } from "@/components/ui/textarea"
import { Receipt } from "lucide-react"
import { addExpense } from "@/services/expenses.service"
import { toast } from "sonner"
import { getErrorMessage } from "@/lib/errors"

interface AddExpenseDialogProps {
  open: boolean
  onClose: () => void
}

function todayLocalDateString() {
  // yyyy-mm-dd in local time, for the date input's default value
  const now = new Date()
  const offset = now.getTimezoneOffset()
  const local = new Date(now.getTime() - offset * 60_000)
  return local.toISOString().slice(0, 10)
}

export function AddExpenseDialog({ open, onClose }: AddExpenseDialogProps) {
  const [amount, setAmount] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [expenseDate, setExpenseDate] = React.useState(todayLocalDateString())
  const [saving, setSaving] = React.useState(false)

  function reset() {
    setAmount("")
    setDescription("")
    setExpenseDate(todayLocalDateString())
  }

  function handleClose() {
    reset()
    onClose()
  }

  async function handleSave() {
    const amt = parseFloat(amount)
    if (isNaN(amt) || amt <= 0 || !description.trim()) return

    setSaving(true)
    try {
      await addExpense({
        amount: amt,
        description,
        expenseDate: new Date(expenseDate),
      })
      toast.success("Expense recorded")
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
          <DialogTitle className="text-base flex items-center gap-2">
            <Receipt className="size-4 text-primary" />
            Log Expense
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">
              Amount <span className="text-muted-foreground">(₱)</span>
            </Label>
            <Input
              type="number"
              placeholder="e.g. 2000.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="h-9 text-sm"
              min={0}
              step={0.5}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Description</Label>
            <Textarea
              placeholder="e.g. March electric bill, tricycle rental for delivery"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="text-sm min-h-[72px] resize-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Date incurred</Label>
            <Input
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="h-9 text-sm"
            />
            <p className="text-[10px] text-muted-foreground">
              When it actually happened — can be different from today if logging late.
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 flex-row">
          <Button variant="outline" size="sm" onClick={handleClose} className="flex-1">
            Cancel
          </Button>
          <Button
            size="sm"
            className="flex-1"
            disabled={!amount || !description.trim() || saving}
            onClick={handleSave}
          >
            {saving ? "Saving…" : "Log Expense"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}