// src/components/layout/new-order-sheet.tsx
"use client"

import * as React from "react"
import { Plus, ShoppingCart, Package, User, Hash } from "lucide-react"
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

const riceVariants = [
  { label: "Sinandomeng", price: 68 },
  { label: "NFA Premium", price: 45 },
  { label: "Dinorado", price: 72 },
  { label: "Jasmine", price: 65 },
  { label: "Brown Rice", price: 70 },
]

export function NewOrderSheet() {
  const [open, setOpen] = React.useState(false)
  const [selectedRice, setSelectedRice] = React.useState("")
  const [qty, setQty] = React.useState("")
  const [customer, setCustomer] = React.useState("")

  const price = riceVariants.find((r) => r.label === selectedRice)?.price ?? 0
  const total = price * Number(qty || 0)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // TODO: hook up to your actual order logic
    console.log({ customer, selectedRice, qty, total })
    setOpen(false)
    setSelectedRice("")
    setQty("")
    setCustomer("")
  }

  return (
    <>
      {/* Floating Action Button */}
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-50 size-14 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
        aria-label="New Order"
      >
        <Plus className="size-6" />
      </button>

      {/* Bottom Sheet */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          className="rounded-t-2xl px-4 pb-8 pt-4 max-h-[85dvh] overflow-y-auto"
        >
          {/* Drag handle */}
          <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-muted" />

          <SheetHeader className="mb-5 text-left">
            <SheetTitle className="flex items-center gap-2 text-lg">
              <ShoppingCart className="size-5 text-primary" />
              New Order
            </SheetTitle>
            <SheetDescription className="text-xs">
              Fill in the details to record a new sales order.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">

            {/* Customer Name */}
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <User className="size-3.5" /> Customer Name
              </Label>
              <Input
                placeholder="e.g. Maria Santos"
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                required
              />
            </div>

            {/* Rice Variant */}
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Package className="size-3.5" /> Rice Variant
              </Label>
              <Select onValueChange={setSelectedRice} value={selectedRice} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select a variant" />
                </SelectTrigger>
                <SelectContent>
                  {riceVariants.map((r) => (
                    <SelectItem key={r.label} value={r.label}>
                      <span>{r.label}</span>
                      <span className="ml-2 text-muted-foreground text-xs">
                        ₱{r.price}/kg
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Quantity */}
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Hash className="size-3.5" /> Quantity (kg)
              </Label>
              <Input
                type="number"
                min={1}
                placeholder="e.g. 5"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                required
              />
            </div>

            {/* Total Preview */}
            {total > 0 && (
              <div className="flex items-center justify-between rounded-xl bg-muted px-4 py-3">
                <span className="text-sm text-muted-foreground">Total</span>
                <span className="text-lg font-bold text-foreground">
                  ₱{total.toLocaleString()}
                </span>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2 mt-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" className="flex-1">
                Confirm Order
              </Button>
            </div>

          </form>
        </SheetContent>
      </Sheet>
    </>
  )
}