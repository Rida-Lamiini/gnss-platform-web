import { useQuery } from "@tanstack/react-query"
import { animate, motion, useMotionValue, useTransform } from "framer-motion"
import { ArrowRight, FolderKanban, MapPin, Satellite, Users } from "lucide-react"
import { useEffect } from "react"
import { Link } from "react-router"
import { Page, PageHeader, Stagger, StaggerItem } from "@/components/page"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { api, type Projet, type Session, type Stats } from "@/lib/api"
import { useMe } from "@/lib/auth"
import { fmtDate, fmtInt, sessionStatus, statutClass, statutLabel } from "@/lib/format"

function Counter({ value }: { value: number }) {
  const mv = useMotionValue(0)
  const text = useTransform(mv, (v) => fmtInt(Math.round(v)))
  useEffect(() => {
    // Background tabs throttle animation frames: show the real number straight away there.
    if (document.hidden) {
      mv.set(value)
      return
    }
    const c = animate(mv, value, { duration: 0.8, ease: "easeOut" })
    return () => c.stop()
  }, [mv, value])
  return <motion.span>{text}</motion.span>
}

export function OverviewPage() {
  const me = useMe()
  const stats = useQuery({ queryKey: ["stats"], queryFn: () => api<Stats>("/carte/stats") })
  const sessions = useQuery({ queryKey: ["sessions", "all"], queryFn: () => api<Session[]>("/sessions") })
  const projets = useQuery({ queryKey: ["projets"], queryFn: () => api<Projet[]>("/projets") })
  const s = stats.data

  const tiles = s && [
    { label: "Active projects", value: s.projets_actifs, icon: FolderKanban, sub: `${fmtInt(s.utilisateurs_actifs)} active accounts` },
    { label: "Field operators", value: s.operateurs, icon: Users, sub: "can sign in on the APK" },
    { label: "Field sessions", value: s.sessions, icon: Satellite, sub: `${fmtInt(s.sessions_non_affectees)} not assigned to a project` },
    { label: "Positions", value: s.positions, icon: MapPin, sub: `${fmtInt(s.positions_rtk_fixe)} RTK fixed · ${fmtInt(s.trames)} raw sentences` },
  ]

  return (
    <Page>
      <PageHeader title={`Hello, ${me.data?.nom.split(" ")[0] ?? ""}`} description="What's happening in the field." />
      {!tiles ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
      ) : (
        <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tiles.map((t) => (
            <StaggerItem key={t.label}>
              <Card className="h-full">
                <CardContent>
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    {t.label}
                    <t.icon className="size-4 text-primary" />
                  </div>
                  <div className="mt-2 text-3xl font-semibold tracking-tight"><Counter value={t.value} /></div>
                  <div className="mt-1 text-xs text-muted-foreground">{t.sub}</div>
                </CardContent>
              </Card>
            </StaggerItem>
          ))}
        </Stagger>
      )}

      {s && s.sessions_non_affectees > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
          <Link to="/sessions?filtre=non_affectees" className="mt-4 flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm hover:bg-amber-500/10">
            <span><strong>{s.sessions_non_affectees}</strong> field session{s.sessions_non_affectees > 1 ? "s are" : " is"} not linked to a project or operator yet.</span>
            <span className="flex items-center gap-1 font-medium text-amber-700 dark:text-amber-300">Assign <ArrowRight className="size-4" /></span>
          </Link>
        </motion.div>
      )}

      <div className="mt-6 grid gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Latest field sessions</CardTitle>
            <Link to="/sessions" className="text-sm text-primary hover:underline">All sessions</Link>
          </CardHeader>
          <CardContent className="grid gap-1">
            {sessions.data?.slice(0, 6).map((x) => {
              const st = sessionStatus(x.statut_final)
              return (
                <div key={x.id} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted/60">
                  <div className="flex size-8 items-center justify-center rounded-md bg-muted text-xs font-medium">#{x.id}</div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{[x.recepteur_marque, x.recepteur_modele].filter(Boolean).join(" ") || x.appareil_nom || "Unknown receiver"}</div>
                    <div className="truncate text-xs text-muted-foreground">{fmtDate(x.debut ?? x.date_capture)} · {fmtInt(x.nb_trames)} sentences · {x.projet_code ?? "No project"}</div>
                  </div>
                  <Badge className={st.cls}>{st.label}</Badge>
                </div>
              )
            }) ?? <Skeleton className="h-40" />}
            {sessions.data?.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No sessions received yet.</p>}
          </CardContent>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Projects</CardTitle>
            <Link to="/projets" className="text-sm text-primary hover:underline">Manage</Link>
          </CardHeader>
          <CardContent className="grid gap-1">
            {projets.data?.slice(0, 6).map((p) => (
              <Link key={p.id} to={`/projets/${p.id}`} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted/60">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{p.nom}</div>
                  <div className="text-xs text-muted-foreground">{p.code} · {p.nb_membres} members · {fmtInt(p.nb_positions)} points</div>
                </div>
                <Badge className={statutClass[p.statut]}>{statutLabel[p.statut]}</Badge>
              </Link>
            )) ?? <Skeleton className="h-40" />}
            {projets.data?.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No projects yet. <Link to="/projets" className="text-primary hover:underline">Create the first one</Link>.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </Page>
  )
}
