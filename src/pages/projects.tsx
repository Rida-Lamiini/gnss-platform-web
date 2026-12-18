import { useQuery } from "@tanstack/react-query"
import { motion } from "framer-motion"
import { CalendarDays, FolderKanban, MapPin, Plus, Satellite, Users } from "lucide-react"
import { useState } from "react"
import { Link, useNavigate } from "react-router"
import { EmptyState, Page, PageHeader, Stagger, StaggerItem } from "@/components/page"
import { ProjectFormDialog } from "@/components/project-form"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { api, type Projet } from "@/lib/api"
import { fmtDate, fmtInt, statutClass, statutLabel } from "@/lib/format"

export function ProjectsPage() {
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()
  const q = useQuery({ queryKey: ["projets"], queryFn: () => api<Projet[]>("/projets") })

  return (
    <Page>
      <PageHeader
        title="Projects"
        description="Survey missions, with their team and the field data they collect."
        actions={<Button onClick={() => setCreating(true)}><Plus /> New project</Button>}
      />
      {!q.data ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-44 rounded-xl" />)}</div>
      ) : q.data.length === 0 ? (
        <EmptyState icon={<FolderKanban className="size-5" />} title="No projects yet">
          Create a project, add field operators to it, then assign incoming sessions.
          <div className="mt-4"><Button onClick={() => setCreating(true)}><Plus /> New project</Button></div>
        </EmptyState>
      ) : (
        <Stagger className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {q.data.map((p) => (
            <StaggerItem key={p.id}>
              <motion.div whileHover={{ y: -2 }} transition={{ duration: 0.15 }}>
                <Link to={`/projets/${p.id}`}>
                  <Card className="h-full transition-shadow hover:shadow-md">
                    <CardContent className="flex h-full flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-mono text-xs text-muted-foreground">{p.code}</span>
                        <Badge className={statutClass[p.statut]}>{statutLabel[p.statut]}</Badge>
                      </div>
                      <h3 className="mt-1 text-base font-semibold leading-snug">{p.nom}</h3>
                      <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{p.client ?? p.description ?? " "}</p>
                      <div className="mt-4 grid grid-cols-3 gap-2 border-t pt-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Users className="size-3.5" />{p.nb_membres}</span>
                        <span className="flex items-center gap-1"><Satellite className="size-3.5" />{p.nb_sessions}</span>
                        <span className="flex items-center gap-1"><MapPin className="size-3.5" />{fmtInt(p.nb_positions)}</span>
                      </div>
                      <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                        <CalendarDays className="size-3.5" />
                        {p.date_debut ? `${fmtDate(p.date_debut)} → ${p.date_fin ? fmtDate(p.date_fin) : "ongoing"}` : "No dates set"}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            </StaggerItem>
          ))}
        </Stagger>
      )}
      {creating && <ProjectFormDialog open onOpenChange={setCreating} onSaved={(id) => navigate(`/projets/${id}`)} />}
    </Page>
  )
}
