import type { StockSummary } from "@/hooks/use-inventory"

interface StockBarProps {
  summary: StockSummary
}

export function StockBar({ summary }: StockBarProps) {
  const maxKg = 300
  const pct = Math.min((summary.totalKg / maxKg) * 100, 100)
  const color =
    summary.status === "empty"
      ? "bg-muted-foreground/30"
      : summary.status === "low"
      ? "bg-red-500"
      : "bg-emerald-500"

  return (
    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
      <div
        className={`h-full rounded-full transition-all ${color}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}