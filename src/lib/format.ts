import type { ProjetStatut, Role } from "./api"

export const roleLabel: Record<Role, string> = { admin: "Admin", superviseur: "Supervisor", operateur: "Field operator" }

export const statutLabel: Record<ProjetStatut, string> = { planifie: "Planned", actif: "Active", termine: "Completed", archive: "Archived" }
export const statutClass: Record<ProjetStatut, string> = {
  planifie: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  actif: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  termine: "bg-muted text-muted-foreground",
  archive: "bg-muted text-muted-foreground/70",
}

/** NMEA GGA fix quality codes. */
export const FIX = [
  { code: 4, label: "RTK fixed", color: "var(--fix-rtk)" },
  { code: 5, label: "RTK float", color: "var(--fix-float)" },
  { code: 2, label: "DGPS", color: "var(--fix-dgps)" },
  { code: 1, label: "GPS (autonomous)", color: "var(--fix-gps)" },
  { code: 0, label: "No fix / other", color: "var(--fix-none)" },
] as const

const sessionStatut: Record<string, { label: string; cls: string }> = {
  flux_nmea_sans_fix: { label: "NMEA, no fix", cls: "bg-amber-500/10 text-amber-700 dark:text-amber-300" },
}
export function sessionStatus(s: string | null) {
  if (!s) return { label: "Not reported", cls: "bg-muted text-muted-foreground" }
  return sessionStatut[s] ?? { label: s.replaceAll("_", " "), cls: "bg-muted text-foreground" }
}

const dtf = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" })
const dttf = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" })
export const fmtDate = (v: string | null | undefined) => (v ? dtf.format(new Date(v)) : "—")
export const fmtDateTime = (v: string | null | undefined) => (v ? dttf.format(new Date(v)) : "—")
export const fmtInt = (n: number) => n.toLocaleString()

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("")
}
