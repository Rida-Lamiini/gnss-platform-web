/** Empty in dev (Vite proxies /api). Set VITE_API_URL when the API lives on another domain. */
const API_BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "")

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const hasBody = init.body !== undefined
  const r = await fetch(`${API_BASE}/api${path}`, {
    method: init.method ?? "GET",
    credentials: "include",
    headers: hasBody ? { "content-type": "application/json" } : undefined,
    body: hasBody ? JSON.stringify(init.body) : undefined,
  })
  const data = await r.json().catch(() => null)
  if (!r.ok) throw new ApiError(r.status, data?.error ?? r.statusText)
  return data as T
}

export type Role = "admin" | "superviseur" | "operateur"
export type Me = { id: number; email: string; nom: string; role: Role }

export type Utilisateur = Me & {
  telephone: string | null
  actif: boolean
  derniere_connexion: string | null
  cree_le: string
  nb_projets: number
  nb_sessions: number
}

export type ProjetStatut = "planifie" | "actif" | "termine" | "archive"
export type Projet = {
  id: number
  code: string
  nom: string
  description: string | null
  client: string | null
  statut: ProjetStatut
  srid_sortie: number
  date_debut: string | null
  date_fin: string | null
  cree_le: string
  nb_membres: number
  nb_sessions: number
  nb_positions: number
  derniere_activite: string | null
}
export type Membre = { id: number; nom: string; email: string; role: Role; actif: boolean; role_projet: "chef" | "operateur" }
export type ProjetDetail = Omit<Projet, "nb_membres" | "nb_sessions" | "nb_positions" | "derniere_activite"> & { membres: Membre[] }

export type Session = {
  id: number
  uuid: string
  debut: string | null
  fin: string | null
  date_capture: string | null
  origine: string
  fichier_source: string | null
  methode_connexion: string | null
  statut_final: string | null
  message_erreur: string | null
  recepteur_marque: string | null
  recepteur_modele: string | null
  recepteur_serie: string | null
  appareil_nom: string | null
  projet_id: number | null
  projet_code: string | null
  projet_nom: string | null
  utilisateur_id: number | null
  utilisateur_nom: string | null
  nb_trames: number
  nb_positions: number
  nb_evenements: number
}

export type Stats = {
  projets_actifs: number
  utilisateurs_actifs: number
  operateurs: number
  sessions: number
  sessions_non_affectees: number
  positions: number
  positions_rtk_fixe: number
  trames: number
}
