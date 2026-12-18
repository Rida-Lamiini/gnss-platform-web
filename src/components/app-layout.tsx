import { useMutation, useQueryClient } from "@tanstack/react-query"
import { motion } from "framer-motion"
import { FolderKanban, LayoutDashboard, LogOut, Map, Satellite, Users } from "lucide-react"
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { api, ApiError } from "@/lib/api"
import { useMe } from "@/lib/auth"
import { initials, roleLabel } from "@/lib/format"
import { BrandMark } from "./brand"

const NAV = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/carte", label: "Map", icon: Map },
  { to: "/projets", label: "Projects", icon: FolderKanban },
  { to: "/sessions", label: "Field sessions", icon: Satellite },
  { to: "/utilisateurs", label: "Users", icon: Users, adminOnly: true },
]

export function AppLayout() {
  const me = useMe()
  const location = useLocation()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const logout = useMutation({
    mutationFn: () => api("/auth/logout", { method: "POST" }),
    onSuccess: () => {
      qc.clear()
      navigate("/login")
    },
  })

  if (me.error instanceof ApiError && me.error.status === 401) return <Navigate to="/login" replace />
  if (!me.data) {
    return (
      <div className="flex h-full">
        <div className="w-60 border-r p-4"><Skeleton className="h-8 w-32" /></div>
        <div className="flex-1 p-8"><Skeleton className="h-8 w-64" /></div>
      </div>
    )
  }
  const user = me.data
  const fullBleed = location.pathname === "/carte"

  return (
    <div className="flex h-full bg-muted/30">
      <aside className="flex w-60 shrink-0 flex-col border-r bg-background">
        <div className="flex items-center gap-2.5 px-5 py-5 text-primary">
          <BrandMark animated />
          <div className="leading-tight">
            <div className="text-sm font-semibold text-foreground">GNSS Field</div>
            <div className="text-xs text-muted-foreground">Admin platform</div>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5 px-3">
          {NAV.filter((n) => !n.adminOnly || user.role === "admin").map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="relative">
              {({ isActive }) => (
                <span className={`relative z-10 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${isActive ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                  {isActive && (
                    <motion.span layoutId="nav-active" className="absolute inset-0 -z-10 rounded-lg bg-muted" transition={{ type: "spring", stiffness: 500, damping: 40 }} />
                  )}
                  <n.icon className={`size-4 ${isActive ? "text-primary" : ""}`} />
                  {n.label}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="border-t p-3">
          <DropdownMenu>
            <DropdownMenuTrigger className="flex w-full items-center gap-2.5 rounded-lg p-2 text-left outline-none hover:bg-muted">
              <Avatar className="size-8"><AvatarFallback className="bg-primary/10 text-xs text-primary">{initials(user.nom)}</AvatarFallback></Avatar>
              <div className="min-w-0 leading-tight">
                <div className="truncate text-sm font-medium">{user.nom}</div>
                <div className="truncate text-xs text-muted-foreground">{roleLabel[user.role]}</div>
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" className="w-52">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => logout.mutate()}><LogOut /> Sign out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>
      <main className={`flex-1 ${fullBleed ? "overflow-hidden" : "overflow-y-auto"}`}>
        <motion.div key={location.pathname} className="h-full" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: "easeOut" }}>
          <Outlet />
        </motion.div>
      </main>
    </div>
  )
}
