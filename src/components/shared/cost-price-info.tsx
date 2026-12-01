import * as React from "react"
import { ChevronRight, TrendingUp } from "lucide-react"
import type { PurchaseOrder, RiceTypeVariant } from "@/db/db"
import { Input } from "@/components/ui/input"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { formatCurrency } from "@/lib/format"
import {
  MARKUP_OPTIONS,
  profitOnStock,
  suggestPackPrice,
  suggestPricePerKg,
  totalLotKg,
  type StockLot,
} from "@/lib/pricing"

interface CostPriceInfoProps {
  latestPurchase?: PurchaseOrder
  latestCostPerKg: number | null
  stockCostRange: { min: number; max: number } | null
  /** Kg on hand grouped by purchase cost, used for "profit on all stock". */
  stockLots?: StockLot[]
  variants: RiceTypeVariant[]
  special: boolean
  /** When given, the suggestion chips become buttons that set the selling price. */
  onApply?: (variantId: number, newPrice: number) => Promise<void> | void
}

const signed = (n: number) => `${n < 0 ? "-" : "+"}${formatCurrency(Math.abs(n))}`

function toneClass(profit: number, perKgProfit: number) {
  if (profit < 0) return "text-red-600"
  if (perKgProfit < 1) return "text-amber-700 dark:text-amber-400"
  return "text-emerald-700 dark:text-emerald-400"
}

function variantLabel(weightKg: number) {
  if (weightKg === 1) return "Per kg"
  if (weightKg === 25) return "Half sack (25 kg)"
  if (weightKg === 50) return "1 sack (50 kg)"
  return `${weightKg} kg pack`
}

function Chip({
  label,
  price,
  isCurrent,
  onClick,
}: {
  label: string
  price: number
  isCurrent: boolean
  onClick?: () => void
}) {
  const base = "rounded-md border px-2 py-1 text-[11px] font-medium"
  const text = `${label} → ${formatCurrency(price)}`

  if (isCurrent) {
    return (
      <span className={`${base} border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400`}>
        {text} ✓
      </span>
    )
  }
  if (!onClick) {
    return <span className={`${base} border-border bg-card text-foreground`}>{text}</span>
  }
  return (
    <button
      onClick={onClick}
      className={`${base} border-border bg-card text-foreground transition-colors hover:border-primary hover:bg-primary/5 hover:text-primary`}
    >
      {text}
    </button>
  )
}

function CostPriceDetails({
  latestPurchase,
  latestCostPerKg,
  stockCostRange,
  stockLots = [],
  variants,
  special,
  onApply,
}: CostPriceInfoProps) {
  const [customMarkup, setCustomMarkup] = React.useState("")

  if (!latestPurchase || latestCostPerKg === null) {
    return (
      <p className="mt-3 text-[11px] text-muted-foreground">
        No purchase recorded yet, so the cost is unknown.
      </p>
    )
  }

  const hasMixedCosts =
    stockCostRange !== null && stockCostRange.max - stockCostRange.min > 0.005

  const perKgVariant = variants.find((v) => v.weight_kg === 1)
  const packVariants = variants
    .filter((v) => v.weight_kg === 5 || v.weight_kg === 10)
    .sort((a, b) => a.weight_kg - b.weight_kg)

  const perKgPrice = perKgVariant?.selling_price ?? 0

  // Rows for "what we earn at the current price"
  // Regular rice: per kg, half sack and sack are all based on the per-kg price (same as the rows above).
  // Special rice: each pack has its own fixed price.
  const profitRows: { key: string; label: string; weightKg: number; profit: number }[] = special
    ? packVariants
        .filter((v) => v.selling_price > 0)
        .map((v) => ({
          key: String(v.id),
          label: variantLabel(v.weight_kg),
          weightKg: v.weight_kg,
          profit: v.selling_price - latestCostPerKg * v.weight_kg,
        }))
    : perKgPrice > 0
    ? variants
        .filter((v) => [1, 25, 50].includes(v.weight_kg))
        .sort((a, b) => a.weight_kg - b.weight_kg)
        .map((v) => ({
          key: String(v.id),
          label: variantLabel(v.weight_kg),
          weightKg: v.weight_kg,
          profit: (perKgPrice - latestCostPerKg) * v.weight_kg,
        }))
    : []

  const stockKg = totalLotKg(stockLots)
  const stockProfit =
    !special && perKgPrice > 0 && stockKg > 0 ? profitOnStock(stockLots, perKgPrice) : null

  const boughtOn = latestPurchase.created_at
    ? new Date(latestPurchase.created_at).toLocaleDateString("en-PH", {
        month: "short",
        day: "numeric",
      })
    : null

  // Custom markup ("add ₱X per kg") for when the usual +₱1/+₱2 isn't what we want
  const markupNum = parseFloat(customMarkup)
  const hasCustom = customMarkup !== "" && Number.isFinite(markupNum) && markupNum >= 0
  const round2 = (n: number) => Math.round(n * 100) / 100

  return (
    <div className="px-1 pb-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Latest cost
          </p>
          <p className="text-sm font-semibold text-foreground">
            {formatCurrency(latestCostPerKg)}
            <span className="text-xs font-normal text-muted-foreground"> /kg</span>
          </p>
          <p className="text-[10px] text-muted-foreground">
            {formatCurrency(latestPurchase.cost_per_sack)} per {latestPurchase.sack_kg} kg sack
            {boughtOn && ` · bought ${boughtOn}`}
          </p>
        </div>
        <TrendingUp className="mt-1 size-4 shrink-0 text-muted-foreground" />
      </div>

      {hasMixedCosts && stockCostRange && (
        <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-400">
          Stock on hand was bought at different prices (
          {formatCurrency(stockCostRange.min)} to {formatCurrency(stockCostRange.max)}
          /kg). Oldest stock is sold first.
        </p>
      )}

      {/* What we earn at the current selling price */}
      {profitRows.length > 0 && (
        <div className="mt-2.5 rounded-md border bg-card px-2.5 py-1.5">
          <p className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground">
            Profit at your current price
          </p>
          {profitRows.map((r) => (
            <div key={r.key} className="flex items-center justify-between py-0.5">
              <span className="text-[11px] text-muted-foreground">{r.label}</span>
              <span
                className={`text-xs font-semibold ${toneClass(r.profit, r.profit / r.weightKg)}`}
              >
                {signed(r.profit)}
              </span>
            </div>
          ))}
          {stockProfit !== null && (
            <div className="mt-1 flex items-center justify-between border-t pt-1.5">
              <span className="text-[11px] text-muted-foreground">
                All stock on hand ({Math.round(stockKg * 100) / 100} kg)
              </span>
              <span
                className={`text-xs font-semibold ${toneClass(stockProfit, stockProfit / stockKg)}`}
              >
                {signed(stockProfit)}
              </span>
            </div>
          )}
          {perKgPrice > 0 && !special && perKgPrice - latestCostPerKg < 0 && (
            <p className="mt-1 text-[10px] text-red-600">
              You're selling below the latest cost.
            </p>
          )}
        </div>
      )}

      {!special && !perKgVariant && (
        <p className="mt-2 text-[11px] text-muted-foreground">
          Set a per-kg price to see your profit.
        </p>
      )}

      {/* Suggestions */}
      {!special && perKgVariant && (
        <div className="mt-2.5">
          <p className="mb-1 text-[10px] text-muted-foreground">Suggested price per kg</p>
          <div className="flex flex-wrap gap-1.5">
            {MARKUP_OPTIONS.map((m) => {
              const price = suggestPricePerKg(latestCostPerKg, m)
              return (
                <Chip
                  key={m}
                  label={`+₱${m}`}
                  price={price}
                  isCurrent={perKgVariant.selling_price === price}
                  onClick={onApply ? () => onApply(perKgVariant.id!, price) : undefined}
                />
              )
            })}
            {hasCustom && (
              <Chip
                label={`+₱${markupNum}`}
                price={round2(latestCostPerKg + markupNum)}
                isCurrent={perKgVariant.selling_price === round2(latestCostPerKg + markupNum)}
                onClick={
                  onApply
                    ? () => onApply(perKgVariant.id!, round2(latestCostPerKg + markupNum))
                    : undefined
                }
              />
            )}
          </div>
        </div>
      )}

      {special &&
        packVariants.map((v) => (
          <div key={v.id} className="mt-2.5">
            <p className="mb-1 text-[10px] text-muted-foreground">
              Suggested price · {v.weight_kg} kg pack
            </p>
            <div className="flex flex-wrap gap-1.5">
              {MARKUP_OPTIONS.map((m) => {
                const price = suggestPackPrice(latestCostPerKg, m, v.weight_kg)
                return (
                  <Chip
                    key={m}
                    label={`+₱${m}/kg`}
                    price={price}
                    isCurrent={v.selling_price === price}
                    onClick={onApply ? () => onApply(v.id!, price) : undefined}
                  />
                )
              })}
              {hasCustom && (
                <Chip
                  label={`+₱${markupNum}/kg`}
                  price={round2((latestCostPerKg + markupNum) * v.weight_kg)}
                  isCurrent={v.selling_price === round2((latestCostPerKg + markupNum) * v.weight_kg)}
                  onClick={
                    onApply
                      ? () => onApply(v.id!, round2((latestCostPerKg + markupNum) * v.weight_kg))
                      : undefined
                  }
                />
              )}
            </div>
          </div>
        ))}

      {/* Own markup */}
      {((!special && perKgVariant) || (special && packVariants.length > 0)) && (
        <div className="mt-2.5 flex items-center gap-2">
          <label className="text-[10px] text-muted-foreground whitespace-nowrap">
            Or add your own profit per kg:
          </label>
          <div className="flex items-center gap-1">
            <span className="text-xs text-muted-foreground">₱</span>
            <Input
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              placeholder="e.g. 5"
              value={customMarkup}
              onChange={(e) => setCustomMarkup(e.target.value)}
              className="h-7 w-20 px-2 py-0 text-xs"
            />
          </div>
        </div>
      )}
    </div>
  )
}


// ─── Compact card row + drawer ───────────────────────────────────────────────

/**
 * Takes one line on the card (cost + profit per kg). Tapping it opens a bottom
 * drawer with the full profit table, suggested prices and the custom markup.
 */
export function CostPriceInfo(props: CostPriceInfoProps & { title: string }) {
  const { title, latestPurchase, latestCostPerKg, stockCostRange, variants, special } = props
  const [open, setOpen] = React.useState(false)

  if (!latestPurchase || latestCostPerKg === null) {
    return (
      <p className="mt-3 text-[11px] text-muted-foreground">
        No purchase recorded yet, so the cost is unknown.
      </p>
    )
  }

  const hasMixedCosts =
    stockCostRange !== null && stockCostRange.max - stockCostRange.min > 0.005

  const perKgPrice = variants.find((v) => v.weight_kg === 1)?.selling_price ?? 0
  const perKgProfit = !special && perKgPrice > 0 ? perKgPrice - latestCostPerKg : null

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-3 flex w-full items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-left transition-colors hover:bg-muted/60"
      >
        <span className="flex min-w-0 items-center gap-2">
          <TrendingUp className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate text-xs text-muted-foreground">
            Cost{" "}
            <span className="font-semibold text-foreground">
              {formatCurrency(latestCostPerKg)}/kg
            </span>
            {hasMixedCosts && <span className="ml-1 text-amber-600">• mixed</span>}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {perKgProfit !== null ? (
            <span className={`text-xs font-semibold ${toneClass(perKgProfit, perKgProfit)}`}>
              {signed(perKgProfit)}/kg
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">Pricing</span>
          )}
          <ChevronRight className="size-3.5 text-muted-foreground" />
        </span>
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          className="rounded-t-2xl px-4 pb-8 pt-4 max-h-[85dvh] overflow-y-auto"
        >
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-muted" />
          <SheetHeader className="mb-1 text-left">
            <SheetTitle className="text-lg">{title}</SheetTitle>
            <SheetDescription className="text-xs">
              Cost, profit and suggested prices
            </SheetDescription>
          </SheetHeader>
          <CostPriceDetails {...props} />
        </SheetContent>
      </Sheet>
    </>
  )
}