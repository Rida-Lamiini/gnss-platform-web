import { useQuery } from "@tanstack/react-query"
import { AnimatePresence, motion } from "framer-motion"
import { Layers, Loader2, MapPinOff } from "lucide-react"
import { Map as MapLibreMap, NavigationControl, Popup, ScaleControl, type GeoJSONSource, type StyleSpecification } from "maplibre-gl"
import type * as GeoJSON from "geojson"
import "maplibre-gl/dist/maplibre-gl.css"
import { useEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from "react-router"
import { SimpleSelect } from "@/components/simple-select"
import { api, type Projet } from "@/lib/api"
import { FIX, fmtDateTime, fmtInt } from "@/lib/format"

type FC = GeoJSON.FeatureCollection<GeoJSON.Point, Record<string, unknown>> & { bbox: [number, number, number, number] | null }

const STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: { type: "raster", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], tileSize: 256, maxzoom: 19, attribution: "© OpenStreetMap contributors" },
    sat: { type: "raster", tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"], tileSize: 256, maxzoom: 19, attribution: "Imagery © Esri" },
  },
  layers: [
    { id: "osm", type: "raster", source: "osm" },
    { id: "sat", type: "raster", source: "sat", layout: { visibility: "none" } },
  ],
}

const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

export function MapPage() {
  const [params, setParams] = useSearchParams()
  const projet = params.get("projet") ?? ""
  const [basemap, setBasemap] = useState<"osm" | "sat">("osm")
  const [hidden, setHidden] = useState<Set<number>>(new Set())
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<MapLibreMap | null>(null)
  const [ready, setReady] = useState(false)

  const projets = useQuery({ queryKey: ["projets"], queryFn: () => api<Projet[]>("/projets") })
  const positions = useQuery({
    queryKey: ["positions", projet],
    queryFn: () => api<FC>(`/carte/positions${projet ? `?projet_id=${projet}` : ""}`),
  })

  const counts = useMemo(() => {
    const c = new Map<number, number>()
    for (const f of positions.data?.features ?? []) {
      const q = Number(f.properties.qualite_fix ?? 0)
      const k = FIX.some((x) => x.code === q) ? q : 0
      c.set(k, (c.get(k) ?? 0) + 1)
    }
    return c
  }, [positions.data])

  // Create the map once.
  useEffect(() => {
    if (!container.current) return
    const m = new MapLibreMap({ container: container.current, style: STYLE, center: [-6.5, 32], zoom: 4.5, attributionControl: { compact: true } })
    m.addControl(new NavigationControl({ visualizePitch: false }), "bottom-right")
    m.addControl(new ScaleControl({ unit: "metric" }), "bottom-left")
    m.on("load", () => {
      const colors = FIX.flatMap((f) => [f.code, cssVar(f.color.slice(4, -1))])
      m.addSource("positions", { type: "geojson", data: { type: "FeatureCollection", features: [] } })
      m.addLayer({
        id: "positions",
        type: "circle",
        source: "positions",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 3, 16, 6, 20, 9],
          "circle-color": ["match", ["coalesce", ["get", "qualite_fix"], 0], ...colors, cssVar("--fix-none")] as never,
          "circle-stroke-color": "#fff",
          "circle-stroke-width": 1.2,
        },
      })
      m.on("mouseenter", "positions", () => (m.getCanvas().style.cursor = "pointer"))
      m.on("mouseleave", "positions", () => (m.getCanvas().style.cursor = ""))
      m.on("click", "positions", (e) => {
        const f = e.features?.[0]
        if (!f) return
        const p = f.properties as Record<string, string | number | null>
        const [lng, lat] = (f.geometry as GeoJSON.Point).coordinates
        const fix = FIX.find((x) => x.code === Number(p.qualite_fix))?.label ?? `Code ${p.qualite_fix ?? "?"}`
        const row = (k: string, v: unknown) => (v === null || v === undefined || v === "" ? "" : `<div style="display:flex;justify-content:space-between;gap:16px"><span style="color:#888">${k}</span><span>${v}</span></div>`)
        new Popup({ closeButton: false, maxWidth: "260px" })
          .setLngLat([lng, lat])
          .setHTML(`<div style="font-size:12px;line-height:1.6">
            <div style="font-weight:600;font-size:13px;margin-bottom:4px">${fix}</div>
            ${row("Lat / Lon", `${lat.toFixed(8)}, ${lng.toFixed(8)}`)}
            ${row("Ellips. height", p.hauteur_m != null ? `${Number(p.hauteur_m).toFixed(3)} m` : "")}
            ${row("Precision", p.precision_m != null ? `${Number(p.precision_m).toFixed(3)} m` : "")}
            ${row("HDOP", p.hdop)}${row("Satellites", p.satellites)}
            ${row("Session", `#${p.session_id}`)}${row("Project", p.projet_code)}${row("Operator", p.operateur)}
            ${row("Received", p.recu_le ? fmtDateTime(String(p.recu_le)) : "")}
          </div>`)
          .addTo(m)
      })
      setReady(true)
    })
    map.current = m
    return () => { m.remove(); map.current = null }
  }, [])

  // Push data + fit.
  useEffect(() => {
    const m = map.current
    if (!ready || !m || !positions.data) return
    ;(m.getSource("positions") as GeoJSONSource).setData(positions.data)
    const b = positions.data.bbox
    if (b) m.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: 80, maxZoom: 18, duration: 800 })
  }, [ready, positions.data])

  useEffect(() => {
    const m = map.current
    if (!ready || !m) return
    m.setLayoutProperty("osm", "visibility", basemap === "osm" ? "visible" : "none")
    m.setLayoutProperty("sat", "visibility", basemap === "sat" ? "visible" : "none")
  }, [ready, basemap])

  useEffect(() => {
    const m = map.current
    if (!ready || !m) return
    const shown = FIX.map((f) => f.code).filter((c) => !hidden.has(c))
    const q = ["coalesce", ["get", "qualite_fix"], 0]
    const known = FIX.map((f) => f.code).filter((c) => c !== 0)
    m.setFilter("positions", ["any",
      ["in", q, ["literal", shown]],
      ...(hidden.has(0) ? [] : [["!", ["in", q, ["literal", known]]]]),
    ] as never)
  }, [ready, hidden])

  const total = positions.data?.features.length ?? 0
  const toggle = (code: number) => setHidden((h) => { const n = new Set(h); if (n.has(code)) n.delete(code); else n.add(code); return n })

  return (
    <div className="relative h-full">
      {/* maplibre's unlayered CSS forces position:relative on the map element, so it gets its own sized wrapper */}
      <div className="absolute inset-0"><div ref={container} className="h-full w-full" /></div>

      <motion.div initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}
        className="absolute top-4 left-4 w-72 rounded-xl border bg-background/95 p-3 shadow-lg backdrop-blur">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-semibold">Field positions</span>
          <span className="flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
            {positions.isFetching && <Loader2 className="size-3 animate-spin" />}{fmtInt(total)} pts
          </span>
        </div>
        <SimpleSelect className="w-full" ariaLabel="Project" value={projet}
          onChange={(v) => setParams(v ? { projet: v } : {})}
          options={[{ value: "", label: "All projects" }, ...(projets.data ?? []).map((p) => ({ value: String(p.id), label: `${p.code} · ${p.nom}` }))]} />
        <div className="mt-3 grid gap-0.5">
          {FIX.map((f) => {
            const off = hidden.has(f.code)
            return (
              <button key={f.code} type="button" onClick={() => toggle(f.code)} aria-pressed={!off}
                className={`flex items-center gap-2 rounded-md px-1.5 py-1 text-left text-sm transition-opacity hover:bg-muted ${off ? "opacity-40" : ""}`}>
                <span className="size-2.5 rounded-full ring-2 ring-white" style={{ background: f.color }} />
                <span className="flex-1">{f.label}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{fmtInt(counts.get(f.code) ?? 0)}</span>
              </button>
            )
          })}
        </div>
      </motion.div>

      <div className="absolute top-4 right-4 flex overflow-hidden rounded-lg border bg-background/95 text-sm shadow-lg backdrop-blur">
        <Layers className="m-2 size-4 text-muted-foreground" />
        {(["osm", "sat"] as const).map((b) => (
          <button key={b} type="button" onClick={() => setBasemap(b)}
            className={`relative px-3 py-1.5 ${basemap === b ? "font-medium" : "text-muted-foreground hover:text-foreground"}`}>
            {basemap === b && <motion.span layoutId="basemap" className="absolute inset-0 bg-muted" />}
            <span className="relative">{b === "osm" ? "Streets" : "Satellite"}</span>
          </button>
        ))}
      </div>

      <AnimatePresence>
        {positions.data && total === 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
            className="pointer-events-none absolute inset-x-0 bottom-10 flex justify-center">
            <div className="pointer-events-auto flex max-w-md items-start gap-3 rounded-xl border bg-background/95 p-4 shadow-lg backdrop-blur">
              <MapPinOff className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
              <div className="text-sm">
                <p className="font-medium">No positions {projet ? "for this project" : "yet"}</p>
                <p className="mt-0.5 text-muted-foreground">
                  Points appear once a receiver reports a fix and the session's positions are saved. Sessions received so far have raw NMEA but no fix.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
