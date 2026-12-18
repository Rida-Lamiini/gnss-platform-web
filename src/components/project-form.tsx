import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Loader2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { Field } from "@/components/page"
import { SimpleSelect } from "@/components/simple-select"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { api, type ProjetDetail, type ProjetStatut } from "@/lib/api"
import { statutLabel } from "@/lib/format"

const SRIDS = [
  { value: "4326", label: "WGS 84 (EPSG:4326)" },
  { value: "26191", label: "Merchich / Nord Maroc (EPSG:26191)" },
  { value: "26192", label: "Merchich / Sud Maroc (EPSG:26192)" },
  { value: "2154", label: "RGF93 / Lambert-93 (EPSG:2154)" },
  { value: "32629", label: "WGS 84 / UTM 29N (EPSG:32629)" },
  { value: "32630", label: "WGS 84 / UTM 30N (EPSG:32630)" },
]

type Initial = Partial<Pick<ProjetDetail, "id" | "code" | "nom" | "description" | "client" | "statut" | "srid_sortie" | "date_debut" | "date_fin">>

export function ProjectFormDialog({ open, onOpenChange, initial, onSaved }: {
  open: boolean
  onOpenChange: (o: boolean) => void
  initial?: Initial
  onSaved?: (id: number) => void
}) {
  const editing = !!initial?.id
  const [f, setF] = useState({
    code: initial?.code ?? "",
    nom: initial?.nom ?? "",
    client: initial?.client ?? "",
    description: initial?.description ?? "",
    statut: (initial?.statut ?? "actif") as ProjetStatut,
    srid_sortie: String(initial?.srid_sortie ?? 4326),
    date_debut: initial?.date_debut ?? "",
    date_fin: initial?.date_fin ?? "",
  })
  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v }))
  const qc = useQueryClient()
  const save = useMutation({
    mutationFn: () => {
      const body = {
        code: f.code, nom: f.nom, statut: f.statut, srid_sortie: Number(f.srid_sortie),
        client: f.client || null, description: f.description || null,
        date_debut: f.date_debut || null, date_fin: f.date_fin || null,
      }
      return editing
        ? api<{ id: number }>(`/projets/${initial!.id}`, { method: "PATCH", body })
        : api<{ id: number }>("/projets", { method: "POST", body })
    },
    onSuccess: (p) => {
      qc.invalidateQueries({ queryKey: ["projets"] })
      qc.invalidateQueries({ queryKey: ["projet", p.id] })
      qc.invalidateQueries({ queryKey: ["stats"] })
      toast.success(editing ? "Project updated" : "Project created")
      onOpenChange(false)
      onSaved?.(p.id)
    },
  })
  const srids = SRIDS.some((s) => s.value === f.srid_sortie) ? SRIDS : [...SRIDS, { value: f.srid_sortie, label: `EPSG:${f.srid_sortie}` }]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit project" : "New project"}</DialogTitle>
            <DialogDescription>Field operators added to a project see it in the mobile app.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Code"><Input required value={f.code} onChange={(e) => set("code")(e.target.value.toUpperCase())} placeholder="CAS-2027-01" /></Field>
            <div className="col-span-2"><Field label="Name"><Input required value={f.nom} onChange={(e) => set("nom")(e.target.value)} placeholder="Topographic survey, lot 4" /></Field></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Client"><Input value={f.client} onChange={(e) => set("client")(e.target.value)} /></Field>
            <Field label="Status">
              <SimpleSelect className="w-full" value={f.statut} onChange={set("statut")} options={Object.entries(statutLabel).map(([value, label]) => ({ value, label }))} />
            </Field>
          </div>
          <Field label="Output coordinate system" hint="Used when exporting this project's points.">
            <SimpleSelect className="w-full" value={f.srid_sortie} onChange={set("srid_sortie")} options={srids} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start date"><Input type="date" value={f.date_debut} onChange={(e) => set("date_debut")(e.target.value)} /></Field>
            <Field label="End date"><Input type="date" value={f.date_fin} onChange={(e) => set("date_fin")(e.target.value)} /></Field>
          </div>
          <Field label="Description">
            <textarea value={f.description} onChange={(e) => set("description")(e.target.value)} rows={3}
              className="rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={save.isPending}>{save.isPending && <Loader2 className="animate-spin" />}{editing ? "Save" : "Create project"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
