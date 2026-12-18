import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { motion } from "framer-motion"
import { Loader2, Pencil, Plus } from "lucide-react"
import { useState } from "react"
import { Navigate } from "react-router"
import { toast } from "sonner"
import { Field, Page, PageHeader } from "@/components/page"
import { SimpleSelect } from "@/components/simple-select"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api, type Role, type Utilisateur } from "@/lib/api"
import { useMe } from "@/lib/auth"
import { fmtDateTime, initials, roleLabel } from "@/lib/format"

const roleClass: Record<Role, string> = {
  admin: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
  superviseur: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  operateur: "bg-primary/10 text-primary",
}
const roleOptions = (Object.keys(roleLabel) as Role[]).map((r) => ({ value: r, label: roleLabel[r] }))

export function UsersPage() {
  const me = useMe()
  const q = useQuery({ queryKey: ["utilisateurs"], queryFn: () => api<Utilisateur[]>("/utilisateurs") })
  const [dialog, setDialog] = useState<{ user?: Utilisateur } | null>(null)
  if (me.data && me.data.role !== "admin") return <Navigate to="/" replace />

  return (
    <Page>
      <PageHeader
        title="Users"
        description="Admins manage everything, supervisors manage projects and sessions, field operators sign in on the mobile app."
        actions={<Button onClick={() => setDialog({})}><Plus /> New user</Button>}
      />
      {!q.data ? <Skeleton className="h-72 rounded-xl" /> : (
        <Card className="py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Projects</TableHead>
                <TableHead className="hidden text-right xl:table-cell">Sessions</TableHead>
                <TableHead>Last sign-in</TableHead>
                <TableHead className="pr-4" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {q.data.map((u, i) => (
                <motion.tr key={u.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i, 15) * 0.02 }}
                  className={`border-b transition-colors hover:bg-muted/50 ${u.actif ? "" : "opacity-55"}`}>
                  <TableCell className="pl-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="size-8"><AvatarFallback className="text-xs">{initials(u.nom)}</AvatarFallback></Avatar>
                      <div>
                        <div className="font-medium">{u.nom}{u.id === me.data?.id && <span className="ml-1.5 text-xs text-muted-foreground">(you)</span>}</div>
                        <div className="text-xs text-muted-foreground">{u.email}{u.telephone && ` · ${u.telephone}`}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell><Badge className={roleClass[u.role]}>{roleLabel[u.role]}</Badge></TableCell>
                  <TableCell>
                    <span className="flex items-center gap-1.5 text-sm">
                      <span className={`size-1.5 rounded-full ${u.actif ? "bg-emerald-500" : "bg-muted-foreground"}`} />{u.actif ? "Active" : "Disabled"}
                    </span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{u.nb_projets}</TableCell>
                  <TableCell className="hidden text-right tabular-nums xl:table-cell">{u.nb_sessions}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{u.derniere_connexion ? fmtDateTime(u.derniere_connexion) : "Never"}</TableCell>
                  <TableCell className="pr-4 text-right">
                    <Button variant="ghost" size="icon-sm" aria-label={`Edit ${u.nom}`} onClick={() => setDialog({ user: u })}><Pencil /></Button>
                  </TableCell>
                </motion.tr>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
      {dialog && <UserDialog user={dialog.user} isSelf={dialog.user?.id === me.data?.id} onClose={() => setDialog(null)} />}
    </Page>
  )
}

function UserDialog({ user, isSelf, onClose }: { user?: Utilisateur; isSelf: boolean; onClose: () => void }) {
  const editing = !!user
  const [f, setF] = useState({ email: user?.email ?? "", nom: user?.nom ?? "", telephone: user?.telephone ?? "", role: user?.role ?? "operateur", actif: user?.actif ?? true, password: "" })
  const qc = useQueryClient()
  const save = useMutation({
    mutationFn: () => editing
      ? api(`/utilisateurs/${user!.id}`, { method: "PATCH", body: { nom: f.nom, telephone: f.telephone || null, role: f.role, actif: f.actif, password: f.password || undefined } })
      : api("/utilisateurs", { method: "POST", body: { email: f.email, nom: f.nom, telephone: f.telephone || null, role: f.role, password: f.password } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["utilisateurs"] })
      qc.invalidateQueries({ queryKey: ["stats"] })
      toast.success(editing ? "User updated" : "User created")
      onClose()
    },
  })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${user!.nom}` : "New user"}</DialogTitle>
            <DialogDescription>{editing ? user!.email : "Share the email and password with the person yourself. They can be changed here later."}</DialogDescription>
          </DialogHeader>
          {!editing && <Field label="Email"><Input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Full name"><Input required value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} /></Field>
            <Field label="Phone"><Input value={f.telephone} onChange={(e) => setF({ ...f, telephone: e.target.value })} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Role"><SimpleSelect className="w-full" disabled={isSelf} value={f.role} onChange={(v) => setF({ ...f, role: v as Role })} options={roleOptions} /></Field>
            {editing && (
              <Field label="Account">
                <SimpleSelect className="w-full" disabled={isSelf} value={f.actif ? "1" : "0"} onChange={(v) => setF({ ...f, actif: v === "1" })}
                  options={[{ value: "1", label: "Active" }, { value: "0", label: "Disabled" }]} />
              </Field>
            )}
          </div>
          <Field label={editing ? "New password" : "Password"} hint={editing ? "Leave empty to keep the current password." : "At least 8 characters."}>
            <Input type="password" autoComplete="new-password" required={!editing} minLength={8} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={save.isPending}>{save.isPending && <Loader2 className="animate-spin" />}{editing ? "Save" : "Create user"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
