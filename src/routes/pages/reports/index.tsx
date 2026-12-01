import { createFileRoute } from "@tanstack/react-router"
import * as React from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Receipt,
  ShoppingCart,
  X,
} from "lucide-react"
import { useReports, emptyReportsFilters } from "@/hooks/use-reports"
import { formatCurrency } from "@/lib/format"
import { DatePicker } from "@/components/ui/date-picker"
import { CashDrawerCheck } from "./cash-drawer-check"

export const Route = createFileRoute("/pages/reports/")({
  component: ReportsPage,
})

// ─── Quick date range presets ──────────────────────────────────────────────

function toDateString(d: Date) {
  const offset = d.getTimezoneOffset()
  const local = new Date(d.getTime() - offset * 60_000)
  return local.toISOString().slice(0, 10)
}

function getPresetRange(preset: "today" | "week" | "month"): { from: string; to: string } {
  const now = new Date()
  const to = toDateString(now)

  if (preset === "today") {
    return { from: to, to }
  }
  if (preset === "week") {
    const from = new Date(now)
    from.setDate(now.getDate() - 6)
    return { from: toDateString(from), to }
  }
  // month
  const from = new Date(now.getFullYear(), now.getMonth(), 1)
  return { from: toDateString(from), to }
}

// ─── Summary card ───────────────────────────────────────────────────────────

function SummaryCard({
  label,
  value,
  icon: Icon,
  tone = "default",
}: {
  label: string
  value: string
  icon: React.ElementType
  tone?: "default" | "positive" | "negative"
}) {
  return (
    <Card className="rounded-xl shadow-sm">
      <CardContent className="p-3.5 flex items-center gap-3">
        <div
          className={`size-9 rounded-lg flex items-center justify-center shrink-0 ${
            tone === "positive"
              ? "bg-emerald-100 dark:bg-emerald-900/30"
              : tone === "negative"
              ? "bg-red-100 dark:bg-red-900/30"
              : "bg-primary/10"
          }`}
        >
          <Icon
            className={`size-4 ${
              tone === "positive"
                ? "text-emerald-600"
                : tone === "negative"
                ? "text-red-600"
                : "text-primary"
            }`}
          />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] text-muted-foreground leading-none">{label}</p>
          <p
            className={`text-base font-bold mt-1 leading-none ${
              tone === "positive"
                ? "text-emerald-600"
                : tone === "negative"
                ? "text-red-600"
                : "text-foreground"
              }`}
          >
            {value}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

function ReportsPage() {
  const { summary, filters, setFilters, isLoading } = useReports()
  const [activePreset, setActivePreset] = React.useState<"today" | "week" | "month" | null>(null)

  function applyPreset(preset: "today" | "week" | "month") {
    const range = getPresetRange(preset)
    setFilters({ dateFrom: range.from, dateTo: range.to })
    setActivePreset(preset)
  }

  function clearFilters() {
    setFilters(emptyReportsFilters)
    setActivePreset(null)
  }

  const hasFilter = filters.dateFrom || filters.dateTo
  const isNetPositive = summary.netProfit >= 0

  return (
    <div className="flex flex-col gap-5 pb-8">
      {/* Header */}
      <div className="mt-4">
        <h1 className="text-xl font-bold text-foreground leading-none">Reports</h1>
        <p className="text-xs text-muted-foreground mt-1">
          Sales, cost of goods sold, and expenses at a glance
        </p>
      </div>

      {/* Quick presets */}
      <div className="flex items-center gap-2 flex-wrap">
        {(["today", "week", "month"] as const).map((p) => (
          <Button
            key={p}
            size="sm"
            variant={activePreset === p ? "default" : "outline"}
            className="h-7 text-xs rounded-lg capitalize"
            onClick={() => applyPreset(p)}
          >
            {p === "today" ? "Today" : p === "week" ? "Last 7 days" : "This month"}
          </Button>
        ))}
        {hasFilter && (
          <Button
            size="sm"
            variant="ghost"
            className="h-7 text-xs gap-1 text-muted-foreground"
            onClick={clearFilters}
          >
            <X className="size-3" /> Clear
          </Button>
        )}
      </div>

      {/* Custom date range */}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-muted-foreground">From</label>
          <DatePicker
            value={filters.dateFrom}
            onChange={(v) => {
              setFilters({ ...filters, dateFrom: v })
              setActivePreset(null)
            }}
            placeholder="Any date"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-muted-foreground">To</label>
          <DatePicker
            value={filters.dateTo}
            onChange={(v) => {
              setFilters({ ...filters, dateTo: v })
              setActivePreset(null)
            }}
            placeholder="Any date"
          />
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground text-center py-12">
          Crunching the numbers…
        </p>
      ) : (
        <>
          {/* Net Profit — the headline number */}
          <Card
            className={`rounded-xl shadow-sm border-2 ${
              isNetPositive
                ? "border-emerald-200 dark:border-emerald-800/50"
                : "border-red-200 dark:border-red-800/50"
            }`}
          >
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Net Profit</p>
                <p
                  className={`text-2xl font-bold mt-0.5 ${
                    isNetPositive ? "text-emerald-600" : "text-red-600"
                  }`}
                >
                  {formatCurrency(summary.netProfit)}
                </p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {summary.saleCount} sale{summary.saleCount !== 1 ? "s" : ""} ·{" "}
                  {summary.expenseCount} expense{summary.expenseCount !== 1 ? "s" : ""}
                </p>
              </div>
              <div
                className={`size-12 rounded-full flex items-center justify-center ${
                  isNetPositive
                    ? "bg-emerald-100 dark:bg-emerald-900/30"
                    : "bg-red-100 dark:bg-red-900/30"
                }`}
              >
                {isNetPositive ? (
                  <TrendingUp className="size-5 text-emerald-600" />
                ) : (
                  <TrendingDown className="size-5 text-red-600" />
                )}
              </div>
            </CardContent>
          </Card>

          {/* Breakdown */}
          <div className="grid grid-cols-2 gap-3">
            <SummaryCard
              label="Total Sales"
              value={formatCurrency(summary.totalSales)}
              icon={ShoppingCart}
            />
            <SummaryCard
              label="Cost of Goods Sold"
              value={formatCurrency(summary.totalCOGS)}
              icon={Wallet}
            />
            <SummaryCard
              label="Gross Profit"
              value={formatCurrency(summary.grossProfit)}
              icon={TrendingUp}
              tone={summary.grossProfit >= 0 ? "positive" : "negative"}
            />
            <SummaryCard
              label="Operating Expenses"
              value={formatCurrency(summary.totalExpenses)}
              icon={Receipt}
            />
          </div>
        </>
      )}

      {/* End-of-day cash check (has its own day picker, independent of the filters above) */}
      <CashDrawerCheck />
    </div>
  )
}