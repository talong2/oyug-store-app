import * as React from "react"
import { useLiveQuery } from "dexie-react-hooks"
import { db } from "@/db/db"

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ExpensesFilters {
  search: string // matches description
  dateFrom: string // yyyy-mm-dd, "" means no lower bound
  dateTo: string // yyyy-mm-dd, "" means no upper bound
}

export const emptyExpensesFilters: ExpensesFilters = {
  search: "",
  dateFrom: "",
  dateTo: "",
}

const PAGE_SIZE = 15

// ─── Hook ─────────────────────────────────────────────────────────────────────

export interface UseExpensesResult {
  page: import("@/db/db").Expense[]
  totalCount: number
  totalAmount: number // sum of the filtered set, not just the current page
  totalPages: number
  currentPage: number
  setCurrentPage: (p: number) => void
  filters: ExpensesFilters
  setFilters: (f: ExpensesFilters) => void
  isLoading: boolean
  pageSize: number
}

export function useExpenses(): UseExpensesResult {
  const expenses = useLiveQuery(
    () => db.expenses.orderBy("expense_date").reverse().toArray(),
    [],
  )

  const [filters, setFiltersState] = React.useState<ExpensesFilters>(emptyExpensesFilters)
  const [currentPage, setCurrentPage] = React.useState(1)

  function setFilters(f: ExpensesFilters) {
    setFiltersState(f)
    setCurrentPage(1)
  }

  const filtered = React.useMemo(() => {
    if (!expenses) return []
    return expenses.filter((e) => {
      if (filters.search.trim()) {
        const q = filters.search.trim().toLowerCase()
        if (!e.description.toLowerCase().includes(q)) return false
      }

      if (filters.dateFrom) {
        const from = new Date(filters.dateFrom)
        from.setHours(0, 0, 0, 0)
        if (e.expense_date < from) return false
      }

      if (filters.dateTo) {
        const to = new Date(filters.dateTo)
        to.setHours(23, 59, 59, 999)
        if (e.expense_date > to) return false
      }

      return true
    })
  }, [expenses, filters])

  const totalCount = filtered.length
  const totalAmount = filtered.reduce((sum, e) => sum + e.amount, 0)
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)

  const page = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filtered.slice(start, start + PAGE_SIZE)
  }, [filtered, safePage])

  const isLoading = expenses === undefined

  return {
    page,
    totalCount,
    totalAmount,
    totalPages,
    currentPage: safePage,
    setCurrentPage,
    filters,
    setFilters,
    isLoading,
    pageSize: PAGE_SIZE,
  }
}