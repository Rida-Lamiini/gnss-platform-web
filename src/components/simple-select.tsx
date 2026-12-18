import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export type Option = { value: string; label: string }

export function SimpleSelect({ value, onChange, options, className, size, disabled, ariaLabel }: {
  value: string
  onChange: (v: string) => void
  options: Option[]
  className?: string
  size?: "sm" | "default"
  disabled?: boolean
  ariaLabel?: string
}) {
  return (
    <Select value={value} onValueChange={(v) => v != null && onChange(String(v))} items={options} disabled={disabled}>
      <SelectTrigger className={className} size={size} aria-label={ariaLabel}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}
