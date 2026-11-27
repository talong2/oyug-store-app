import { AlertTriangle, ClipboardCopy, Plus } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { Supplier } from "@/db/db"
import { computeStockSummary, formatKg } from "@/hooks/use-inventory"
import type { RiceTypeWithInventory } from "@/hooks/use-inventory"
import { formatCurrency } from "@/lib/format"

interface RestockListProps {
  items: RiceTypeWithInventory[]
  suppliers: Supplier[]
  onAddStock: (rt: RiceTypeWithInventory) => void
}

function lastBoughtText(rt: RiceTypeWithInventory, suppliers: Supplier[]): string | null {
  const po = rt.latestPurchase
  if (!po) return null
  const supplier = suppliers.find((s) => s.id === po.supplier_id)
  const base = `${po.sack_kg} kg sack @ ${formatCurrency(po.cost_per_sack)}`
  return supplier ? `${base} from ${supplier.name}` : base
}

export function RestockList({ items, suppliers, onAddStock }: RestockListProps) {
  if (items.length === 0) return null

  async function handleCopy() {
    const today = new Date().toLocaleDateString("en-PH", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
    const lines = items.map((rt) => {
      const kg = computeStockSummary(rt.batches).totalKg
      const last = lastBoughtText(rt, suppliers)
      const left = kg === 0 ? "out of stock" : `${formatKg(kg)} left`
      return `• ${rt.name}: ${left}${last ? ` (last bought: ${last})` : ""}`
    })
    const text = `Restock list (${today})\n${lines.join("\n")}`

    try {
      await navigator.clipboard.writeText(text)
      toast.success("Restock list copied")
    } catch {
      toast.error("Couldn't copy. Your browser blocked clipboard access.")
    }
  }

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/30">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="size-4 shrink-0 text-amber-600" />
          <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
            Restock list ({items.length})
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="h-7 gap-1 rounded-lg text-xs"
          onClick={handleCopy}
        >
          <ClipboardCopy className="size-3" />
          Copy
        </Button>
      </div>

      <div className="mt-2 divide-y divide-amber-200/70 dark:divide-amber-800/50">
        {items.map((rt) => {
          const summary = computeStockSummary(rt.batches)
          const last = lastBoughtText(rt, suppliers)
          return (
            <div key={rt.id} className="flex items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-medium text-foreground">{rt.name}</p>
                  {summary.status === "empty" ? (
                    <Badge className="bg-muted-foreground text-[10px] hover:bg-muted-foreground">
                      Out
                    </Badge>
                  ) : (
                    <Badge className="bg-red-500 text-[10px] hover:bg-red-500">Low</Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {summary.totalKg === 0 ? "None left" : `${formatKg(summary.totalKg)} left`}
                  {last && ` · last bought: ${last}`}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="h-7 shrink-0 gap-1 rounded-lg bg-card text-xs"
                onClick={() => onAddStock(rt)}
              >
                <Plus className="size-3" />
                Add Stock
              </Button>
            </div>
          )
        })}
      </div>
    </div>
  )
}