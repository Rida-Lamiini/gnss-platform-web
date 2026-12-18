import { TriangleAlert } from "lucide-react"
import { useRouteError } from "react-router"
import { Button } from "@/components/ui/button"

export function RouteError() {
  const error = useRouteError()
  const message = error instanceof Error ? error.message : "Unexpected error"
  return (
    <div className="flex h-full items-center justify-center p-8">
      <div className="max-w-md text-center">
        <TriangleAlert className="mx-auto mb-3 size-8 text-destructive" />
        <h1 className="text-lg font-semibold">Something went wrong</h1>
        <p className="mt-1 text-sm text-muted-foreground">{message}</p>
        <Button className="mt-4" onClick={() => window.location.reload()}>Reload</Button>
      </div>
    </div>
  )
}
