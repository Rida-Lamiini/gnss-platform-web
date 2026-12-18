/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** API origin, e.g. https://api.example.com. Leave empty to use the same origin (dev proxy). */
  readonly VITE_API_URL?: string
}
