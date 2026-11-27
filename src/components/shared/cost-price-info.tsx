import { TrendingUp } from "lucide-react"
import type { PurchaseOrder, RiceTypeVariant } from "@/db/db"
import { formatCurrency } from "@/lib/format"
import { MARKUP_OPTIONS, suggestPackPrice, suggestPricePerKg } from "@/lib/pricing"

interface CostPriceInfoProps {
  latestPurchase?: PurchaseOrder
  latestCostPerKg: number | null
  stockCostRange: { min: number; max: number } | null
  variants: RiceTypeVariant[]
  special: boolean
  /** When given, the suggestion chips become buttons that set the selling price. */
  onApply?: (variantId: number, newPrice: number) => Promise<void> | void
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

export function CostPriceInfo({
  latestPurchase,
  latestCostPerKg,
  stockCostRange,
  variants,
  special,
  onApply,
}: CostPriceInfoProps) {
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

  // How much we make per kg at the current selling price (regular rice only).
  const currentMargin =
    perKgVariant && perKgVariant.selling_price > 0
      ? perKgVariant.selling_price - latestCostPerKg
      : null

  const boughtOn = latestPurchase.created_at
    ? new Date(latestPurchase.created_at).toLocaleDateString("en-PH", {
        month: "short",
        day: "numeric",
      })
    : null

  return (
    <div className="mt-3 rounded-lg border bg-muted/30 px-3 py-2.5">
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

      {!special && perKgVariant && (
        <>
          {currentMargin !== null && (
            <p
              className={`mt-2 text-[11px] ${
                currentMargin < 0
                  ? "text-red-600"
                  : currentMargin < 1
                  ? "text-amber-700 dark:text-amber-400"
                  : "text-emerald-700 dark:text-emerald-400"
              }`}
            >
              {currentMargin < 0
                ? `Selling ${formatCurrency(Math.abs(currentMargin))}/kg below the latest cost`
                : `Profit now: ${formatCurrency(currentMargin)}/kg over the latest cost`}
            </p>
          )}
          <div className="mt-2">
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
            </div>
          </div>
        </>
      )}

      {special &&
        packVariants.map((v) => (
          <div key={v.id} className="mt-2">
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
            </div>
          </div>
        ))}
    </div>
  )
}