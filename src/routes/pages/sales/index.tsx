import { createFileRoute } from "@tanstack/react-router"
import * as React from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Receipt,
  Search,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  User,
  Package,
  X,
} from "lucide-react"
import { useSales, emptyFilters } from "@/hooks/use-sales"
import { formatCurrency } from "@/lib/format"
import { DatePicker } from "@/components/ui/date-picker"

export const Route = createFileRoute("/pages/sales/")({
  component: SalesPage,
})

function formatDateTime(d?: Date) {
  if (!d) return "—"
  return d.toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

function SalesPage() {
  const {
    page,
    totalCount,
    totalAmount,
    totalPages,
    currentPage,
    setCurrentPage,
    filters,
    setFilters,
    riceTypeOptions,
    isLoading,
    pageSize,
  } = useSales()

  const [filtersOpen, setFiltersOpen] = React.useState(false)
  const [, setActivePreset] = React.useState<"today" | "week" | "month" | null>(null)

  const activeFilterCount = [
    filters.search,
    filters.riceTypeId,
    filters.dateFrom,
    filters.dateTo,
  ].filter(Boolean).length

  const rangeStart = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const rangeEnd = Math.min(currentPage * pageSize, totalCount)

  return (
    <div className="flex flex-col gap-4 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between mt-4">
        <div>
          <h1 className="text-xl font-bold text-foreground leading-none">Sales</h1>
          <p className="text-xs text-muted-foreground mt-1">
            {totalCount} transaction{totalCount !== 1 ? "s" : ""}
          </p>
        </div>
        <Button
          size="sm"
          variant={activeFilterCount > 0 ? "default" : "outline"}
          className="gap-1.5 h-8 text-xs rounded-lg"
          onClick={() => setFiltersOpen((v) => !v)}
        >
          <SlidersHorizontal className="size-3.5" />
          Filters
          {activeFilterCount > 0 && (
            <Badge className="ml-0.5 h-4 min-w-4 px-1 text-[10px] bg-primary-foreground text-primary">
              {activeFilterCount}
            </Badge>
          )}
        </Button>
      </div>

      {/* Total for the filtered range */}
      <Card className="rounded-xl">
        <CardContent className="p-3.5 flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Total {activeFilterCount > 0 ? "(filtered)" : ""}
          </p>
          <p className="text-lg font-bold text-foreground">{formatCurrency(totalAmount)}</p>
        </CardContent>
      </Card>

      {/* Search — always visible, quickest filter */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
        <Input
          placeholder="Search receipt # or customer"
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          className="pl-9 h-9 text-sm"
        />
      </div>

      {/* Collapsible filter panel */}
      {filtersOpen && (
        <Card className="rounded-xl">
          <CardContent className="p-3 flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-muted-foreground">Rice Type</label>
              <Select
                value={filters.riceTypeId || "all"}
                onValueChange={(v) =>
                  setFilters({ ...filters, riceTypeId: v === "all" ? "" : v })
                }
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="All rice types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All rice types</SelectItem>
                  {riceTypeOptions.map((rt) => (
                    <SelectItem key={rt.id} value={String(rt.id)}>
                      {rt.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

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

            {activeFilterCount > 0 && (
              <Button
                size="sm"
                variant="ghost"
                className="h-8 text-xs gap-1.5 self-start text-muted-foreground"
                onClick={() => setFilters(emptyFilters)}
              >
                <X className="size-3.5" />
                Clear all filters
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* States */}
      {isLoading ? (
        <p className="text-sm text-muted-foreground text-center py-12">
          Loading transactions…
        </p>
      ) : page.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <div className="size-14 rounded-full bg-muted flex items-center justify-center">
            <Receipt className="size-6 text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">No transactions found</p>
            <p className="text-xs text-muted-foreground mt-1">
              {activeFilterCount > 0
                ? "Try adjusting your filters."
                : "Sales will show up here once recorded."}
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Transaction cards */}
          <div className="flex flex-col gap-2.5">
            {page.map((sale) => (
              <Card key={sale.id} className="rounded-xl shadow-sm overflow-hidden">
                <CardContent className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="size-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <Package className="size-4 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground leading-tight truncate">
                          {sale.riceTypeName}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {sale.variantLabel} · {sale.quantity}{" "}
                          {sale.quantity !== 1 ? "units" : "unit"}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm font-bold text-foreground shrink-0">
                      {formatCurrency(sale.total)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-border">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Receipt className="size-3 text-muted-foreground shrink-0" />
                      <span className="text-[11px] text-muted-foreground truncate">
                        {sale.receipt_number}
                      </span>
                    </div>
                    {sale.customer_name && (
                      <div className="flex items-center gap-1 shrink-0">
                        <User className="size-3 text-muted-foreground" />
                        <span className="text-[11px] text-muted-foreground">
                          {sale.customer_name}
                        </span>
                      </div>
                    )}
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1.5">
                    {formatDateTime(sale.created_at)}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between gap-2 mt-2">
            <p className="text-[11px] text-muted-foreground">
              {rangeStart}–{rangeEnd} of {totalCount}
            </p>
            <div className="flex items-center gap-1.5">
              <Button
                size="icon"
                variant="outline"
                className="size-8 rounded-lg"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage(currentPage - 1)}
              >
                <ChevronLeft className="size-4" />
              </Button>
              <span className="text-xs text-muted-foreground min-w-[3.5rem] text-center">
                {currentPage} / {totalPages}
              </span>
              <Button
                size="icon"
                variant="outline"
                className="size-8 rounded-lg"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}