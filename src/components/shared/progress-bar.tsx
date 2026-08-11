// src/components/shared/progress-bar.tsx
interface ProgressBarProps {
  pct: number
  colorClassName: string
  className?: string
}

export function ProgressBar({ pct, colorClassName, className }: ProgressBarProps) {
  const clamped = Math.min(Math.max(pct, 0), 100)
  return (
    <div className={`h-1.5 w-full rounded-full bg-muted overflow-hidden ${className ?? ""}`}>
      <div
        className={`h-full rounded-full transition-all ${colorClassName}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}