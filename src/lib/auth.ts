import { useQuery } from "@tanstack/react-query"
import { api, type Me } from "./api"

export function useMe() {
  return useQuery({ queryKey: ["me"], queryFn: () => api<Me>("/auth/me"), retry: false, staleTime: 60_000 })
}
