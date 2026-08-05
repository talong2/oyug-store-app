import { Archive, PackageOpen } from "lucide-react"
import { formatKg } from "@/hooks/use-inventory"
import type { StockSummary } from "@/hooks/use-inventory"

interface SackPillsProps {
  summary: StockSummary
}

export function SackPills({ summary }: SackPillsProps) {
  return (
    <div className="flex flex-wrap gap-1.5 mt-2">
      {summary.sealedSacks.map((s, i) => (
        <div
          key={i}
          className="flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-md px-2 py-1"
        >
          <Archive className="size-3 text-emerald-600" />
          <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
            {s.count} × {s.weight}kg sealed
          </span>
        </div>
      ))}
      {summary.openedSacks.map((s, i) => (
        <div
          key={i}
          className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-md px-2 py-1"
        >
          <PackageOpen className="size-3 text-amber-600" />
          <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
            {s.weight}kg sack · {formatKg(s.kgRemaining)} left
          </span>
        </div>
      ))}
      {summary.totalKg === 0 && (
        <div className="flex items-center gap-1 bg-muted rounded-md px-2 py-1">
          <span className="text-[11px] text-muted-foreground">No stock</span>
        </div>
      )}
    </div>
  )
}