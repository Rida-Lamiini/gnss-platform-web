import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowLeft, Map, Pencil, Satellite, UserPlus, X } from "lucide-react"
import { useState } from "react"
import { Link, useParams } from "react-router"
import { toast } from "sonner"
import { Page } from "@/components/page"
import { ProjectFormDialog } from "@/components/project-form"
import { SimpleSelect } from "@/components/simple-select"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { api, type ProjetDetail, type Session, type Utilisateur } from "@/lib/api"
import { fmtDate, fmtInt, initials, roleLabel, sessionStatus, statutClass, statutLabel } from "@/lib/format"

export function ProjectDetailPage() {
  const id = Number(useParams().id)
  const qc = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [newMember, setNewMember] = useState("")
  const [newRole, setNewRole] = useState("operateur")
  const p = useQuery({ queryKey: ["projet", id], queryFn: () => api<ProjetDetail>(`/projets/${id}`) })
  const users = useQuery({ queryKey: ["utilisateurs"], queryFn: () => api<Utilisateur[]>("/utilisateurs") })
  const sessions = useQuery({ queryKey: ["sessions", id], queryFn: () => api<Session[]>(`/sessions?projet_id=${id}`) })

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["projet", id] })
    qc.invalidateQueries({ queryKey: ["projets"] })
    qc.invalidateQueries({ queryKey: ["utilisateurs"] })
  }
  const add = useMutation({
    mutationFn: () => api(`/projets/${id}/membres`, { method: "POST", body: { utilisateur_id: Number(newMember), role_projet: newRole } }),
    onSuccess: () => { setNewMember(""); refresh(); toast.success("Member added") },
  })
  const remove = useMutation({
    mutationFn: (uid: number) => api(`/projets/${id}/membres/${uid}`, { method: "DELETE" }),
    onSuccess: refresh,
  })

  if (p.error) return <Page><p className="text-destructive">{p.error.message}</p></Page>
  if (!p.data) return <Page><Skeleton className="h-10 w-80" /><Skeleton className="mt-6 h-64" /></Page>
  const proj = p.data
  const memberIds = new Set(proj.membres.map((m) => m.id))
  const candidates = (users.data ?? []).filter((u) => u.actif && !memberIds.has(u.id))

  return (
    <Page>
      <Link to="/projets" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Projects</Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm text-muted-foreground">{proj.code}</span>
            <Badge className={statutClass[proj.statut]}>{statutLabel[proj.statut]}</Badge>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{proj.nom}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {[proj.client, proj.date_debut && `${fmtDate(proj.date_debut)} → ${proj.date_fin ? fmtDate(proj.date_fin) : "ongoing"}`, `EPSG:${proj.srid_sortie}`].filter(Boolean).join(" · ")}
          </p>
          {proj.description && <p className="mt-3 max-w-2xl text-sm">{proj.description}</p>}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" nativeButton={false} render={<Link to={`/carte?projet=${id}`} />}><Map /> Open on map</Button>
          <Button variant="outline" onClick={() => setEditing(true)}><Pencil /> Edit</Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Team</CardTitle>
            <CardDescription>Operators listed here see this project in the field app.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (newMember) add.mutate() }}>
              <SimpleSelect className="min-w-48 flex-1" value={newMember} onChange={setNewMember} ariaLabel="User to add"
                options={[{ value: "", label: candidates.length ? "Choose a user…" : "Everyone is already a member" }, ...candidates.map((u) => ({ value: String(u.id), label: `${u.nom} · ${roleLabel[u.role]}` }))]} />
              <SimpleSelect className="w-32" value={newRole} onChange={setNewRole} ariaLabel="Role in project"
                options={[{ value: "operateur", label: "Operator" }, { value: "chef", label: "Team lead" }]} />
              <Button type="submit" disabled={!newMember || add.isPending}><UserPlus /> Add</Button>
            </form>
            <div className="grid gap-1">
              <AnimatePresence initial={false}>
                {proj.membres.map((m) => (
                  <motion.div key={m.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                    className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted/60">
                    <Avatar className="size-8"><AvatarFallback className="text-xs">{initials(m.nom)}</AvatarFallback></Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{m.nom} {!m.actif && <span className="text-xs text-destructive">(disabled)</span>}</div>
                      <div className="truncate text-xs text-muted-foreground">{m.email}</div>
                    </div>
                    <Badge variant="outline">{m.role_projet === "chef" ? "Team lead" : "Operator"}</Badge>
                    <Button variant="ghost" size="icon-sm" aria-label={`Remove ${m.nom}`} onClick={() => remove.mutate(m.id)}><X /></Button>
                  </motion.div>
                ))}
              </AnimatePresence>
              {proj.membres.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No members yet.</p>}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle>Field sessions</CardTitle>
              <CardDescription>Assign sessions from the Field sessions page.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" nativeButton={false} render={<Link to="/sessions" />}><Satellite /> All sessions</Button>
          </CardHeader>
          <CardContent className="grid gap-1">
            {sessions.data?.map((s) => {
              const st = sessionStatus(s.statut_final)
              return (
                <div key={s.id} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted/60">
                  <div className="flex size-8 items-center justify-center rounded-md bg-muted text-xs font-medium">#{s.id}</div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm">{fmtDate(s.debut ?? s.date_capture)} · {s.utilisateur_nom ?? "No operator"}</div>
                    <div className="text-xs text-muted-foreground">{fmtInt(s.nb_trames)} sentences · {fmtInt(s.nb_positions)} positions</div>
                  </div>
                  <Badge className={st.cls}>{st.label}</Badge>
                </div>
              )
            }) ?? <Skeleton className="h-24" />}
            {sessions.data?.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No sessions linked to this project yet.</p>}
          </CardContent>
        </Card>
      </div>
      {editing && <ProjectFormDialog open onOpenChange={setEditing} initial={proj} />}
    </Page>
  )
}
