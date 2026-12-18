import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { motion } from "framer-motion"
import { Satellite } from "lucide-react"
import { useSearchParams } from "react-router"
import { toast } from "sonner"
import { EmptyState, Page, PageHeader } from "@/components/page"
import { SimpleSelect } from "@/components/simple-select"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { api, type Projet, type Session, type Utilisateur } from "@/lib/api"
import { fmtDate, fmtInt, sessionStatus } from "@/lib/format"

export function SessionsPage() {
  const [params, setParams] = useSearchParams()
  const filtre = params.get("filtre") === "non_affectees" ? "non_affectees" : "toutes"
  const qc = useQueryClient()
  const sessions = useQuery({
    queryKey: ["sessions", filtre],
    queryFn: () => api<Session[]>(filtre === "non_affectees" ? "/sessions?projet_id=none" : "/sessions"),
  })
  const projets = useQuery({ queryKey: ["projets"], queryFn: () => api<Projet[]>("/projets") })
  const users = useQuery({ queryKey: ["utilisateurs"], queryFn: () => api<Utilisateur[]>("/utilisateurs") })

  const assign = useMutation({
    mutationFn: ({ id, body }: { id: number; body: { projet_id?: number | null; utilisateur_id?: number | null } }) =>
      api(`/sessions/${id}`, { method: "PATCH", body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sessions"] })
      qc.invalidateQueries({ queryKey: ["projets"] })
      qc.invalidateQueries({ queryKey: ["stats"] })
      toast.success("Session updated")
    },
  })

  const projetOpts = [{ value: "", label: "— No project —" }, ...(projets.data ?? []).map((p) => ({ value: String(p.id), label: `${p.code} · ${p.nom}` }))]
  const userOpts = [{ value: "", label: "— No operator —" }, ...(users.data ?? []).filter((u) => u.actif).map((u) => ({ value: String(u.id), label: u.nom }))]

  return (
    <Page>
      <PageHeader
        title="Field sessions"
        description="Each session is one receiver connection or imported capture file. Link it to a project and the operator who ran it."
        actions={
          <Tabs value={filtre} onValueChange={(v) => setParams(v === "toutes" ? {} : { filtre: String(v) })}>
            <TabsList>
              <TabsTrigger value="toutes">All</TabsTrigger>
              <TabsTrigger value="non_affectees">Unassigned</TabsTrigger>
            </TabsList>
          </Tabs>
        }
      />
      {!sessions.data ? (
        <Skeleton className="h-72 rounded-xl" />
      ) : sessions.data.length === 0 ? (
        <EmptyState icon={<Satellite className="size-5" />} title={filtre === "non_affectees" ? "Every session is assigned" : "No sessions yet"}>
          {filtre === "non_affectees" ? "Nice, nothing left to sort." : "Sessions appear here as soon as the field app or the import tool sends them."}
        </EmptyState>
      ) : (
        <Card className="py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Session</TableHead>
                <TableHead>Receiver</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden text-right xl:table-cell">Data</TableHead>
                <TableHead>Project</TableHead>
                <TableHead className="pr-4">Operator</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sessions.data.map((s, i) => {
                const st = sessionStatus(s.statut_final)
                return (
                  <motion.tr key={s.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i, 15) * 0.02 }}
                    className="border-b transition-colors hover:bg-muted/50">
                    <TableCell className="pl-4">
                      <div className="font-medium">#{s.id}</div>
                      <div className="text-xs text-muted-foreground">{fmtDate(s.debut ?? s.date_capture)}</div>
                    </TableCell>
                    <TableCell>
                      <div>{[s.recepteur_marque, s.recepteur_modele].filter(Boolean).join(" ") || s.appareil_nom || "—"}</div>
                      <div className="max-w-48 truncate text-xs text-muted-foreground" title={s.fichier_source ?? undefined}>
                        {s.recepteur_serie && `S/N ${s.recepteur_serie} · `}{s.origine === "import_fichier" ? "file import" : s.methode_connexion ?? s.origine}
                      </div>
                    </TableCell>
                    <TableCell><Badge className={st.cls} title={s.message_erreur ?? undefined}>{st.label}</Badge></TableCell>
                    <TableCell className="hidden text-right text-xs text-muted-foreground tabular-nums xl:table-cell">
                      <div>{fmtInt(s.nb_trames)} sentences</div>
                      <div className={s.nb_positions ? "text-foreground" : ""}>{fmtInt(s.nb_positions)} positions</div>
                    </TableCell>
                    <TableCell>
                      <SimpleSelect size="sm" className="w-44" ariaLabel={`Project for session ${s.id}`} value={s.projet_id ? String(s.projet_id) : ""} options={projetOpts}
                        onChange={(v) => assign.mutate({ id: s.id, body: { projet_id: v ? Number(v) : null } })} />
                    </TableCell>
                    <TableCell className="pr-4">
                      <SimpleSelect size="sm" className="w-36" ariaLabel={`Operator for session ${s.id}`} value={s.utilisateur_id ? String(s.utilisateur_id) : ""} options={userOpts}
                        onChange={(v) => assign.mutate({ id: s.id, body: { utilisateur_id: v ? Number(v) : null } })} />
                    </TableCell>
                  </motion.tr>
                )
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </Page>
  )
}
