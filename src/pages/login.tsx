import { useMutation, useQueryClient } from "@tanstack/react-query"
import { motion } from "framer-motion"
import { Loader2 } from "lucide-react"
import { useState } from "react"
import { Navigate, useNavigate } from "react-router"
import { BrandMark } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { api, type Me } from "@/lib/api"
import { useMe } from "@/lib/auth"

export function LoginPage() {
  const me = useMe()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const login = useMutation({
    mutationFn: () => api<Me>("/auth/login", { method: "POST", body: { email, password } }),
    onSuccess: (u) => {
      qc.setQueryData(["me"], u)
      navigate("/")
    },
  })

  if (me.data) return <Navigate to="/" replace />

  return (
    <div className="grid h-full lg:grid-cols-2">
      <div className="flex items-center justify-center p-8">
        <motion.form
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          onSubmit={(e) => {
            e.preventDefault()
            login.mutate()
          }}
          className="w-full max-w-sm"
        >
          <div className="mb-8 flex items-center gap-2.5 text-primary">
            <BrandMark size={32} />
            <span className="text-lg font-semibold text-foreground">GNSS Field</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="mt-1 mb-6 text-sm text-muted-foreground">Admin and supervisor accounts only. Field operators use the mobile app.</p>
          <div className="grid gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-10" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="h-10" />
            </div>
            {login.error && (
              <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="text-sm text-destructive">
                {login.error.message}
              </motion.p>
            )}
            <Button type="submit" size="lg" className="h-10" disabled={login.isPending}>
              {login.isPending && <Loader2 className="animate-spin" />} Sign in
            </Button>
          </div>
        </motion.form>
      </div>
      <Constellation />
    </div>
  )
}

/** Decorative panel: receiver at the centre, satellites on orbits. */
function Constellation() {
  const orbits = [
    { r: 90, dur: 28, sats: [0, 180] },
    { r: 150, dur: 42, sats: [60, 200, 300] },
    { r: 215, dur: 60, sats: [30, 140, 250] },
  ]
  return (
    <div className="relative hidden overflow-hidden bg-[oklch(0.22_0.03_200)] text-[oklch(0.85_0.1_178)] lg:block">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,oklch(0.35_0.07_185/.6),transparent_60%)]" />
      <svg className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" width="520" height="520" viewBox="-260 -260 520 520">
        {orbits.map((o) => (
          <g key={o.r}>
            <circle r={o.r} fill="none" stroke="currentColor" strokeOpacity=".18" strokeDasharray="2 6" />
            <motion.g animate={{ rotate: 360 }} transition={{ duration: o.dur, repeat: Infinity, ease: "linear" }}>
              {o.sats.map((a) => (
                <g key={a} transform={`rotate(${a}) translate(${o.r} 0)`}>
                  <circle r="9" fill="currentColor" fillOpacity=".12" />
                  <circle r="3.5" fill="currentColor" />
                </g>
              ))}
            </motion.g>
          </g>
        ))}
        {[0, 1, 2].map((i) => (
          <motion.circle key={i} r="10" fill="none" stroke="currentColor" initial={{ scale: 1, opacity: 0.6 }}
            animate={{ scale: 9, opacity: 0 }} transition={{ duration: 4, repeat: Infinity, delay: i * 1.33, ease: "easeOut" }} />
        ))}
        <circle r="6" fill="currentColor" />
      </svg>
      <div className="absolute right-10 bottom-10 left-10 text-white/90">
        <p className="text-lg font-medium">From the receiver to the map.</p>
        <p className="mt-1 text-sm text-white/60">Field teams capture with GNSS receivers; sessions, raw NMEA and positions land here.</p>
      </div>
    </div>
  )
}
