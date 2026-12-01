import * as React from "react"
import { useLiveQuery } from "dexie-react-hooks"
import { Banknote } from "lucide-react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { DatePicker } from "@/components/ui/date-picker"
import { db } from "@/db/db"
import { formatCurrency } from "@/lib/format"

// yyyy-mm-dd in the device's local time (not UTC), so "today" matches the store's day.
function toLocalDateString(d: Date): string {
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

function Row({
  label,
  value,
  strong,
}: {
  label: string
  value: string
  strong?: boolean
}) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className={`text-xs ${strong ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
        {label}
      </span>
      <span className={`text-sm ${strong ? "font-bold text-foreground" : "font-medium text-foreground"}`}>
        {value}
      </span>
    </div>
  )
}

/**
 * End-of-day cash check: how much money SHOULD be in the drawer vs what you counted.
 * Expected = opening cash + the day's sales - the day's expenses.
 */
export function CashDrawerCheck() {
  const [day, setDay] = React.useState(() => toLocalDateString(new Date()))
  const [opening, setOpening] = React.useState("")
  const [counted, setCounted] = React.useState("")

  const sales = useLiveQuery(() => db.sales.toArray(), [])
  const expenses = useLiveQuery(() => db.expenses.toArray(), [])

  const figures = React.useMemo(() => {
    if (!sales || !expenses) return null
    const daySales = sales.filter((s) => s.created_at && toLocalDateString(new Date(s.created_at)) === day)
    const dayExpenses = expenses.filter(
      (e) => e.expense_date && toLocalDateString(new Date(e.expense_date)) === day,
    )
    return {
      saleCount: daySales.length,
      expenseCount: dayExpenses.length,
      totalSales: daySales.reduce((sum, s) => sum + s.total, 0),
      totalExpenses: dayExpenses.reduce((sum, e) => sum + e.amount, 0),
    }
  }, [sales, expenses, day])

  const openingNum = parseFloat(opening) || 0
  const countedNum = parseFloat(counted)
  const hasCounted = counted !== "" && !isNaN(countedNum)

  const expectedCash = figures ? openingNum + figures.totalSales - figures.totalExpenses : 0
  const difference = hasCounted ? Math.round((countedNum - expectedCash) * 100) / 100 : 0

  return (
    <Card className="rounded-xl shadow-sm">
      <CardHeader className="px-4 pt-4 pb-2">
        <div className="flex items-center gap-2.5">
          <div className="size-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <Banknote className="size-4 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground leading-tight">Cash drawer check</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Compare the app's numbers with the cash you counted
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-4 pb-4 pt-1 flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">Day</Label>
          <DatePicker value={day} onChange={(v) => v && setDay(v)} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">
            Opening cash <span className="text-muted-foreground">(₱ in the drawer at the start of the day)</span>
          </Label>
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            placeholder="e.g. 1000"
            value={opening}
            onChange={(e) => setOpening(e.target.value)}
            className="h-9 text-sm"
          />
        </div>

        {!figures ? (
          <p className="text-xs text-muted-foreground text-center py-3">Loading…</p>
        ) : (
          <>
            <div className="rounded-lg border bg-muted/30 px-3 divide-y divide-border">
              <Row label={`Sales (${figures.saleCount})`} value={formatCurrency(figures.totalSales)} />
              <Row label={`Expenses (${figures.expenseCount})`} value={`- ${formatCurrency(figures.totalExpenses)}`} />
              <Row label="Opening cash" value={formatCurrency(openingNum)} />
              <Row label="Should be in the drawer" value={formatCurrency(expectedCash)} strong />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">
                Cash you counted <span className="text-muted-foreground">(₱)</span>
              </Label>
              <Input
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                placeholder="Count the drawer, then type it here"
                value={counted}
                onChange={(e) => setCounted(e.target.value)}
                className="h-9 text-sm"
              />
            </div>

            {hasCounted && (
              <div
                className={`rounded-lg border px-3 py-2.5 text-sm font-semibold ${
                  difference === 0
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400"
                    : difference > 0
                    ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-400"
                    : "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/30 dark:text-red-400"
                }`}
              >
                {difference === 0
                  ? "Balanced. The drawer matches the app."
                  : difference > 0
                  ? `Over by ${formatCurrency(difference)}`
                  : `Short by ${formatCurrency(Math.abs(difference))}`}
              </div>
            )}

            <p className="text-[10px] text-muted-foreground leading-relaxed">
              This counts every sale as cash and every expense as paid from the drawer. If a sale was on
              credit (utang) or an expense was paid from somewhere else, the numbers will be off by that amount.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  )
}