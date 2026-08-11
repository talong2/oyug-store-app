import * as React from "react"
import { useLiveQuery } from "dexie-react-hooks"
import { db } from "@/db/db"

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ReportsFilters {
  dateFrom: string // yyyy-mm-dd, "" means no lower bound
  dateTo: string // yyyy-mm-dd, "" means no upper bound
}

export const emptyReportsFilters: ReportsFilters = {
  dateFrom: "",
  dateTo: "",
}

export interface ReportsSummary {
  totalSales: number
  totalCOGS: number
  grossProfit: number // totalSales - totalCOGS
  totalExpenses: number
  netProfit: number // grossProfit - totalExpenses
  saleCount: number
  expenseCount: number
}

export interface UseReportsResult {
  summary: ReportsSummary
  filters: ReportsFilters
  setFilters: (f: ReportsFilters) => void
  isLoading: boolean
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function withinRange(date: Date | undefined, from: string, to: string): boolean {
  if (!date) return false
  if (from) {
    const fromDate = new Date(from)
    fromDate.setHours(0, 0, 0, 0)
    if (date < fromDate) return false
  }
  if (to) {
    const toDate = new Date(to)
    toDate.setHours(23, 59, 59, 999)
    if (date > toDate) return false
  }
  return true
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useReports(): UseReportsResult {
  const sales = useLiveQuery(() => db.sales.toArray(), [])
  const deductions = useLiveQuery(() => db.sale_batch_deductions.toArray(), [])
  const expenses = useLiveQuery(() => db.expenses.toArray(), [])

  const [filters, setFilters] = React.useState<ReportsFilters>(emptyReportsFilters)

  const summary = React.useMemo<ReportsSummary>(() => {
    if (!sales || !deductions || !expenses) {
      return {
        totalSales: 0,
        totalCOGS: 0,
        grossProfit: 0,
        totalExpenses: 0,
        netProfit: 0,
        saleCount: 0,
        expenseCount: 0,
      }
    }

    // Sales within range, keyed by id for the COGS join below
    const salesInRange = sales.filter((s) => withinRange(s.created_at, filters.dateFrom, filters.dateTo))
    const salesInRangeIds = new Set(salesInRange.map((s) => s.id!))

    const totalSales = salesInRange.reduce((sum, s) => sum + s.total, 0)

    // sale_batch_deductions has no created_at of its own that matters here —
    // it belongs to whichever sale it was deducted for, so filter by that
    // sale's date, not the deduction row's own created_at.
    const totalCOGS = deductions
      .filter((d) => salesInRangeIds.has(d.sale_id))
      .reduce((sum, d) => sum + d.kg_deducted * d.cost_per_kg_snapshot, 0)

    const expensesInRange = expenses.filter((e) =>
      withinRange(e.expense_date, filters.dateFrom, filters.dateTo),
    )
    const totalExpenses = expensesInRange.reduce((sum, e) => sum + e.amount, 0)

    const grossProfit = totalSales - totalCOGS
    const netProfit = grossProfit - totalExpenses

    return {
      totalSales,
      totalCOGS,
      grossProfit,
      totalExpenses,
      netProfit,
      saleCount: salesInRange.length,
      expenseCount: expensesInRange.length,
    }
  }, [sales, deductions, expenses, filters])

  const isLoading = sales === undefined || deductions === undefined || expenses === undefined

  return { summary, filters, setFilters, isLoading }
}