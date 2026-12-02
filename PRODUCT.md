# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React com Vite e TypeScript estrito, React Router, TanStack Query, MSW para simular a API REST, React Hook Form com Zod, Tailwind CSS com tokens em variáveis CSS, Radix UI e ícones Lucide. Sem Next.js e sem backend na fase de protótipo. O mesmo front será ligado depois a uma API ASP.NET. Definido no `CLAUDE.md`.

## Users

| Persona | Papel | Trabalho | O que precisa ver primeiro |
| --- | --- | --- | --- |
| Marina, gestora do PMO da ICT | `GestorPMO` | Acompanhar o portfólio e prestar contas ao financiador | Projetos atrasados e data da próxima prestação de contas |
| Rafael, pesquisador e líder técnico | `Pesquisador` | Executar entregas e registrar a prova do que fez | Suas entregas e como registrar uma evidência rápido |
| Carlos, engenheiro da empresa parceira | `RepresentanteEmpresa` | Acompanhar o projeto contratado e aprovar entregas | Andamento do projeto e o que espera a aprovação dele |

Júlia, pesquisadora, aparece nos dados de exemplo. Todos os nomes são fictícios.

## Product Purpose

Rotta é um SaaS B2B: um workspace compartilhado entre ICTs (instituições de pesquisa) e as empresas que contratam projetos de PD&I. Cada projeto anda por marcos, cada marco guarda as evidências do que foi entregue, e o relatório do financiador (EMBRAPII, ANP) sai do que já foi registrado.

Tagline: "PD&I no rumo, do contrato à prestação de contas."

## Positioning

Junta execução compartilhada com a empresa, evidência registrada por marco e as regras dos financiadores brasileiros.

## Operating Context

- Hipótese de problema, em validação: a evidência fica espalhada em e-mails, atas e planilhas, é reconstruída no fim de cada período de prestação de contas (semestral na EMBRAPII) e a empresa acompanha de fora, pedindo status.
- Hipótese de causa raiz: quem registra a evidência não ganha nada com isso no dia a dia.
- Ciclo da entrega: Planejada → Em execução → Aguardando aprovação → Aprovada, com Devolvida → Em execução. Atrasada é calculada: prazo vencido e ainda não aprovada. O estado do marco é derivado das entregas.
- O protótipo é usado de dois jeitos, com o mesmo peso: conduzido ao vivo (notebook ou projetor, na banca e nas conversas de validação) e por link, para a pessoa testar sozinha.
- Banca do Ford Enter em 22/12/2026, com avaliadores do SENAI CIMATEC (quem executa projetos) e da Ford (quem contrata). A interface precisa mostrar valor para os dois lados.

## Capabilities and Constraints

- Telas T1 a T10, descritas na seção 4 do `CLAUDE.md`. Nada fora da lista sem perguntar; ideias viram issues com label `ideia`.
- Toda tela com dados tem estados carregando, vazio e erro, simuláveis por `?estado=`.
- Seletor de papel visível no topo, rotulado "Modo demonstração".
- Dados em memória. Nunca usar dados reais de instituições, empresas ou pessoas.
- Desktop primeiro (1280 a 1440 px), funcionando bem até 768 px. Celular não é prioridade.
- Vocabulário do domínio: ICT, Empresa parceira, PMO, Financiador, Marco, Entrega, Evidência, Prestação de contas, TRL.
- O estado de espera pela empresa se chama **Aguardando aprovação** (decidido em 01/12/2026; substitui "Aguardando evidência" do design system).
- Temas claro e escuro (decidido em 01/12/2026). Claro é o padrão.

## Brand Commitments

- Nome Rotta, identidade na direção "Trajetória". Fonte da verdade: design system https://claude.ai/artifact/W9j5ErKDJmsR5aqeg4k56d, com os tokens da seção 6 do `CLAUDE.md`.
- Tipografia Montserrat. Elemento gráfico: chevron, com moderação.
- Logo oficial: `src/assets/brand/rotta-logo-positivo.jpg`.
- Voz: português do Brasil, frases curtas, sem travessões, sem exclamações ou emoji, botões com verbo primeiro, sem frases genéricas de onboarding.
- Anti-referências: template genérico de dashboard, gradientes roxo e azul, cards com borda colorida na esquerda, três cards iguais centralizados, ícones de foguete, lâmpada ou cérebro, emojis, ilustrações 3D, glassmorphism, textos de marketing dentro do produto.

## Evidence on Hand

- Apenas dados fictícios: "Instituto de Tecnologia Exemplo", "Montadora Horizonte S.A.", e o projeto "Sistema de diagnóstico de baterias para veículos elétricos" (detalhes na seção 11 do `CLAUDE.md`).
- O problema e a causa raiz ainda são hipóteses. Não há depoimentos, métricas ou clientes; não inventar.

## Product Principles

1. Registrar uma evidência é mais rápido que mandar um e-mail, com meta de menos de 1 minuto.
2. Todo registro dá retorno visível na hora: a entrega muda de estado, a empresa é avisada, o marco avança.
3. O relatório é consequência do que foi registrado, não um trabalho separado.
4. Cada papel vê primeiro o que depende dele.
5. A empresa parceira acompanha de dentro, sem precisar pedir status.

## Accessibility & Inclusion

Uso por teclado, foco visível, rótulos em todos os controles e contraste mínimo de 4,5:1 nos dois temas. Estados sempre com rótulo em texto, nunca só cor.
