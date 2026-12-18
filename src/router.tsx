import { createBrowserRouter } from "react-router"
import { AppLayout } from "./components/app-layout"
import { RouteError } from "./components/route-error"
import { LoginPage } from "./pages/login"
import { OverviewPage } from "./pages/overview"
import { ProjectDetailPage } from "./pages/project-detail"
import { ProjectsPage } from "./pages/projects"
import { SessionsPage } from "./pages/sessions"
import { UsersPage } from "./pages/users"

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage />, errorElement: <RouteError /> },
  {
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <OverviewPage /> },
      { path: "carte", lazy: async () => ({ Component: (await import("./pages/map")).MapPage }) },
      { path: "projets", element: <ProjectsPage /> },
      { path: "projets/:id", element: <ProjectDetailPage /> },
      { path: "sessions", element: <SessionsPage /> },
      { path: "utilisateurs", element: <UsersPage /> },
    ],
  },
])
