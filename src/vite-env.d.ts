/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Public address of the source code, set at build time (for example by the deploy workflow). */
  readonly VITE_REPO_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
