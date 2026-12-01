import * as React from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Package, Plus, Layers, ChevronDown, ChevronUp, Sparkles } from "lucide-react"
import { StockBar } from "./stock-bar"
import { SackPills } from "./sack-pills"
import { CostPriceInfo } from "@/components/shared/cost-price-info"
import { formatCurrency } from "@/lib/format"
import {
  computeStockSummary,
  isSpecialRice,
  formatKg,
} from "@/hooks/use-inventory"
import type { RiceTypeWithInventory, BatchWithWeight } from "@/hooks/use-inventory"

interface InventoryCardProps {
  riceType: RiceTypeWithInventory
  onAddStock: (rt: RiceTypeWithInventory) => void
}

export function InventoryCard({ riceType, onAddStock }: InventoryCardProps) {
  const [expanded, setExpanded] = React.useState(false)
  const summary = computeStockSummary(riceType.batches)
  const special = isSpecialRice(riceType.variants)

  return (
    <Card
      className={`rounded-xl shadow-sm overflow-hidden ${
        special ? "border-amber-200 dark:border-amber-800/50" : ""
      }`}
    >
      <CardHeader className="px-4 py-3 pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <div
              className={`size-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                special ? "bg-amber-100 dark:bg-amber-900/30" : "bg-primary/10"
              }`}
            >
              {special ? (
                <Sparkles className="size-4 text-amber-600" />
              ) : (
                <Package className="size-4 text-primary" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-semibold text-foreground leading-tight">
                  {riceType.name}
                </p>
                {!riceType.is_active && (
                  <Badge variant="secondary" className="text-[10px]">
                    Inactive
                  </Badge>
                )}
                {summary.status === "low" && (
                  <Badge className="text-[10px] bg-red-500 hover:bg-red-500">
                    Low Stock
                  </Badge>
                )}
                {summary.status === "empty" && (
                  <Badge className="text-[10px] bg-muted-foreground hover:bg-muted-foreground">
                    Out of Stock
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {riceType.description || (special ? "Special rice" : "Regular rice")}
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-sm font-bold text-foreground">
              {formatKg(summary.totalKg)}
            </p>
            <p className="text-[10px] text-muted-foreground">in stock</p>
          </div>
        </div>

        <div className="mt-3">
          <StockBar summary={summary} />
        </div>
        <SackPills summary={summary} />
        <CostPriceInfo
          title={riceType.name}
          latestPurchase={riceType.latestPurchase}
          latestCostPerKg={riceType.latestCostPerKg}
          stockCostRange={riceType.stockCostRange}
          stockLots={riceType.stockLots}
          variants={riceType.variants}
          special={special}
        />
      </CardHeader>

      <CardContent className="px-4 pb-3 pt-1">
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
          >
            <Layers className="size-3" />
            {riceType.batches.length} batch
            {riceType.batches.length !== 1 ? "es" : ""}
            {expanded ? (
              <ChevronUp className="size-3" />
            ) : (
              <ChevronDown className="size-3" />
            )}
          </button>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs gap-1 rounded-lg"
            onClick={() => onAddStock(riceType)}
          >
            <Plus className="size-3" />
            Add Stock
          </Button>
        </div>

        {expanded && riceType.batches.length > 0 && (
          <div className="mt-3 divide-y divide-border rounded-lg border overflow-hidden">
            {riceType.batches.map((batch: BatchWithWeight) => {
              const weight = batch.sack_kg ?? 50
              const kgRem = batch.open_kg_remaining ?? 0
              const sealed = batch.sacks_remaining - batch.open_sacks_count
              const statusLabel =
                batch.status === 2
                  ? "Depleted"
                  : batch.open_sacks_count > 0
                  ? "Opened"
                  : "Sealed"

              return (
                <div
                  key={batch.id}
                  className="px-3 py-2.5 flex items-center justify-between bg-card"
                >
                  <div>
                    <p className="text-xs font-medium text-foreground">
                      Batch #{batch.id} · {weight}kg sacks
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {sealed} sealed · {batch.open_sacks_count} opened
                      {batch.open_sacks_count > 0 && ` (${formatKg(kgRem)} left)`}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      Cost {formatCurrency(batch.cost_per_sack)} per sack ·{" "}
                      {formatCurrency(batch.cost_per_kg)}/kg
                      {batch.bought_at &&
                        ` · ${new Date(batch.bought_at).toLocaleDateString("en-PH", {
                          month: "short",
                          day: "numeric",
                        })}`}
                    </p>
                  </div>
                  <Badge
                    variant="secondary"
                    className={`text-[10px] ${
                      batch.status === 2
                        ? "text-muted-foreground"
                        : batch.open_sacks_count > 0
                        ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                        : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                    }`}
                  >
                    {statusLabel}
                  </Badge>
                </div>
              )
            })}
          </div>
        )}

        {expanded && riceType.batches.length === 0 && (
          <p className="text-xs text-muted-foreground mt-2 text-center py-2">
            No batches recorded yet.
          </p>
        )}
      </CardContent>
    </Card>
  )
}