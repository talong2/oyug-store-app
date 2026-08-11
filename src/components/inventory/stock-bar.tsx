import { ProgressBar } from "@/components/shared/progress-bar"
import type { StockSummary } from "@/hooks/use-inventory"

const MAX_KG = 300

export function StockBar({ summary }: { summary: StockSummary }) {
  const pct = (summary.totalKg / MAX_KG) * 100
  const colorClassName =
    summary.status === "empty"
      ? "bg-muted-foreground/30"
      : summary.status === "low"
      ? "bg-red-500"
      : "bg-emerald-500"

  return <ProgressBar pct={pct} colorClassName={colorClassName} />
}