import { createFileRoute } from "@tanstack/react-router"
import * as React from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, Package, AlertTriangle } from "lucide-react"
import { InventoryCard } from "@/components/inventory/inventory-card"
import { AddRiceTypeDialog } from "@/components/inventory/add-rice-type-dialog"
import { AddStockDialog } from "@/components/inventory/add-stock-dialog"
import { useInventory } from "@/hooks/use-inventory"
import type { RiceTypeWithInventory } from "@/hooks/use-inventory"

export const Route = createFileRoute("/pages/products/inventory/inventory")({
  component: InventoryPage,
})

function InventoryPage() {
  const [addTypeOpen, setAddTypeOpen] = React.useState(false)
  const [restockTarget, setRestockTarget] = React.useState<RiceTypeWithInventory | null>(null)

  const {
    combined,
    regularRice,
    specialRice,
    suppliers,
    lowStockCount,
    isLoading,
  } = useInventory()

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between mt-4">
        <div>
          <h1 className="text-xl font-bold text-foreground leading-none">
            Inventory
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {combined.length} rice type{combined.length !== 1 ? "s" : ""} · stock
            per sack & kg
          </p>
        </div>
        <Button
          size="sm"
          className="gap-1.5 h-8 text-xs rounded-lg"
          onClick={() => setAddTypeOpen(true)}
        >
          <Plus className="size-3.5" />
          New Rice Type
        </Button>
      </div>

      {/* Low stock banner */}
      {lowStockCount > 0 && (
        <div className="flex items-start gap-2.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-3">
          <AlertTriangle className="size-4 text-amber-600 mt-0.5 shrink-0" />
          <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
            <span className="font-semibold">
              {lowStockCount} rice type{lowStockCount !== 1 ? "s" : ""}
            </span>{" "}
            {lowStockCount === 1 ? "is" : "are"} low or out of stock. Restock
            soon.
          </p>
        </div>
      )}

      {/* States */}
      {isLoading ? (
        <p className="text-sm text-muted-foreground text-center py-12">
          Loading inventory…
        </p>
      ) : combined.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <div className="size-14 rounded-full bg-muted flex items-center justify-center">
            <Package className="size-6 text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">
              No rice types yet
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Add your first rice type to get started.
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => setAddTypeOpen(true)}
            className="gap-1.5 mt-1"
          >
            <Plus className="size-3.5" /> New Rice Type
          </Button>
        </div>
      ) : (
        <>
          {regularRice.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-3">
                <h2 className="text-[15px] font-semibold text-secondary-foreground">
                  Regular Rice
                </h2>
                <Badge variant="secondary" className="text-[10px]">
                  {regularRice.length}
                </Badge>
              </div>
              <div className="flex flex-col gap-3">
                {regularRice.map((rt) => (
                  <InventoryCard
                    key={rt.id}
                    riceType={rt}
                    onAddStock={setRestockTarget}
                  />
                ))}
              </div>
            </section>
          )}

          {specialRice.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-3">
                <h2 className="text-[15px] font-semibold text-secondary-foreground">
                  Special Rice
                </h2>
                <Badge
                  variant="secondary"
                  className="text-[10px] bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                >
                  {specialRice.length}
                </Badge>
              </div>
              <div className="flex flex-col gap-3">
                {specialRice.map((rt) => (
                  <InventoryCard
                    key={rt.id}
                    riceType={rt}
                    onAddStock={setRestockTarget}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Dialogs */}
      <AddRiceTypeDialog
        open={addTypeOpen}
        onClose={() => setAddTypeOpen(false)}
        suppliers={suppliers}
      />
      <AddStockDialog
        riceType={restockTarget}
        open={restockTarget !== null}
        onClose={() => setRestockTarget(null)}
        suppliers={suppliers}
      />
    </div>
  )
}