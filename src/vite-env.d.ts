/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Адрес API заявок. Если не задан, данные берутся из статического JSON рядом с сайтом. */
  readonly VITE_API_BASE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
