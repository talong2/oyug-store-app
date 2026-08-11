import * as React from "react"
import { useLiveQuery } from "dexie-react-hooks"
import { db } from "@/db/db"
import type { Sale, RiceType, } from "@/db/db"

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SaleWithDetails extends Sale {
  riceTypeName: string
  variantLabel: string
}

export interface SalesFilters {
  search: string // matches receipt_number or customer_name
  riceTypeId: string // "" means all
  dateFrom: string // yyyy-mm-dd, "" means no lower bound
  dateTo: string // yyyy-mm-dd, "" means no upper bound
}

export const emptyFilters: SalesFilters = {
  search: "",
  riceTypeId: "",
  dateFrom: "",
  dateTo: "",
}

const PAGE_SIZE = 15

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getVariantLabel(weightKg: number) {
  if (weightKg === 1) return "Per kg"
  if (weightKg === 5) return "5 kg pack"
  if (weightKg === 10) return "10 kg pack"
  if (weightKg === 25) return "Half sack (25 kg)"
  if (weightKg === 50) return "1 sack (50 kg)"
  return `${weightKg} kg`
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export interface UseSalesResult {
  page: SaleWithDetails[]
  totalCount: number
  totalAmount: number
  totalPages: number
  currentPage: number
  setCurrentPage: (p: number) => void
  filters: SalesFilters
  setFilters: (f: SalesFilters) => void
  riceTypeOptions: RiceType[]
  isLoading: boolean
  pageSize: number
}

export function useSales(): UseSalesResult {
  const sales = useLiveQuery(
    () => db.sales.orderBy("created_at").reverse().toArray(),
    [],
  )
  const variants = useLiveQuery(() => db.rice_type_variants.toArray(), [])
  const riceTypes = useLiveQuery(() => db.rice_types.toArray(), [])

  const [filters, setFiltersState] = React.useState<SalesFilters>(emptyFilters)
  const [currentPage, setCurrentPage] = React.useState(1)

  // Reset to page 1 whenever filters change, so you don't get stuck on an
  // out-of-range page after narrowing the result set.
  function setFilters(f: SalesFilters) {
    setFiltersState(f)
    setCurrentPage(1)
  }

  const combined = React.useMemo<SaleWithDetails[]>(() => {
    if (!sales || !variants || !riceTypes) return []
    const variantById = new Map(variants.map((v) => [v.id!, v]))
    const riceTypeById = new Map(riceTypes.map((rt) => [rt.id!, rt]))

    return sales.map((sale) => {
      const variant = variantById.get(sale.rice_type_variant_id)
      const riceType = variant ? riceTypeById.get(variant.rice_type_id) : undefined
      return {
        ...sale,
        riceTypeName: riceType?.name ?? "Unknown",
        variantLabel: variant ? getVariantLabel(variant.weight_kg) : "—",
      }
    })
  }, [sales, variants, riceTypes])

  const filtered = React.useMemo(() => {
    return combined.filter((s) => {
      if (filters.search.trim()) {
        const q = filters.search.trim().toLowerCase()
        const matchesReceipt = s.receipt_number.toLowerCase().includes(q)
        const matchesCustomer = (s.customer_name ?? "").toLowerCase().includes(q)
        if (!matchesReceipt && !matchesCustomer) return false
      }

      if (filters.riceTypeId) {
        const variant = variants?.find((v) => v.id === s.rice_type_variant_id)
        if (!variant || String(variant.rice_type_id) !== filters.riceTypeId) return false
      }

      if (filters.dateFrom) {
        const from = new Date(filters.dateFrom)
        from.setHours(0, 0, 0, 0)
        if (!s.created_at || s.created_at < from) return false
      }

      if (filters.dateTo) {
        const to = new Date(filters.dateTo)
        to.setHours(23, 59, 59, 999)
        if (!s.created_at || s.created_at > to) return false
      }

      return true
    })
  }, [combined, variants, filters])

  const totalCount = filtered.length
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
  const totalAmount = filtered.reduce((sum, s) => sum + s.total, 0)
  const safePage = Math.min(currentPage, totalPages)

  const page = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filtered.slice(start, start + PAGE_SIZE)
  }, [filtered, safePage])

  const isLoading = sales === undefined || variants === undefined || riceTypes === undefined

  return {
    page,
    totalCount,
    totalAmount,
    totalPages,
    currentPage: safePage,
    setCurrentPage,
    filters,
    setFilters,
    riceTypeOptions: riceTypes ?? [],
    isLoading,
    pageSize: PAGE_SIZE,
  }
}