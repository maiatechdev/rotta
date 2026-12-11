/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** `true` liga a API simulada (MSW) no navegador: desenvolvimento sem backend e plano B da banca. */
  readonly VITE_API_SIMULADA?: string
  /** `true` mostra os atalhos de entrada e o seletor de papel da demonstração. */
  readonly VITE_MODO_DEMO?: string
  /** Senha das contas fictícias do seed, usada pelos atalhos do modo demonstração. */
  readonly VITE_SENHA_DEMO?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
