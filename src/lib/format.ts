// src/lib/format.ts

/**
 * Centralized formatting helpers.
 * Import these instead of re-writing toLocaleString formatting inline.
 */

export function formatCurrency(amount: number): string {
  return `₱${amount.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function formatKg(kg: number): string {
  return `${kg.toLocaleString("en-PH")} kg`
}