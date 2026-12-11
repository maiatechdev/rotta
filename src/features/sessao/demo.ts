/**
 * Modo demonstração (CLAUDE.md, seção 9): atalhos de entrada e troca de papel, só com
 * VITE_MODO_DEMO=true e a senha das contas do seed em VITE_SENHA_DEMO. A troca é um login de
 * verdade com o usuário do seed, nunca um id trocado no navegador. No build de produção, sem as
 * variáveis, nada disto aparece. As pessoas são fictícias, as mesmas do seed.
 */
export const MODO_DEMO = import.meta.env.VITE_MODO_DEMO === 'true' && Boolean(import.meta.env.VITE_SENHA_DEMO)

export const SENHA_DEMO: string = import.meta.env.VITE_SENHA_DEMO ?? ''

export interface PersonaDemo {
  email: string
  primeiroNome: string
  cargo: string
}

export const PERSONAS_DEMO: PersonaDemo[] = [
  { email: 'marina@instituto.exemplo', primeiroNome: 'Marina', cargo: 'Gestora do PMO' },
  { email: 'rafael@instituto.exemplo', primeiroNome: 'Rafael', cargo: 'Pesquisador e líder técnico' },
  { email: 'carlos@empresa.exemplo', primeiroNome: 'Carlos', cargo: 'Engenheiro de baterias' },
]
