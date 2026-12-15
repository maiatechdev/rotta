# Rotta · MVP

PD&I no rumo, do contrato à prestação de contas.

Workspace compartilhado entre ICTs e empresas parceiras para projetos de PD&I: cada projeto anda por marcos, cada marco guarda as evidências do que foi entregue, e a empresa aprova ou devolve cada entrega.
- **Front:** React.
- **API:** ASP.NET Core (.NET 10).
- **Banco:** PostgreSQL.
- **Sessão:** cookie, sem token no navegador.

Todos os dados são fictícios.

**No ar:**
- https://rotta-phi-inky.vercel.app: API e banco reais.
- https://rotta-plano-b.vercel.app: plano B da banca, com a API simulada no navegador.

Cada envio para a `main` atualiza os dois.

## Primeira vez: do zero ao fluxo da demo

Precisa de:
- **Node 22** ou mais novo;
- **SDK do .NET 10**;
- **Docker** (Docker Desktop no Windows e no macOS).

```bash
git clone https://github.com/maiatechdev/rotta.git && cd rotta
npm install

# 1. Banco local (PostgreSQL 17, porta 5432)
docker compose up -d

# 2. API (em outro terminal)
cd api
dotnet tool restore
dotnet dev-certs https --trust     # certificado HTTPS de desenvolvimento, só na primeira vez
dotnet user-secrets set "ConnectionStrings:Rotta" "Host=localhost;Port=5432;Database=rotta;Username=rotta;Password=rotta_local" --project src/Rotta.Api
dotnet run --project src/Rotta.Api --launch-profile https

# 3. Front (de volta à raiz)
npm run dev
```

Abra http://localhost:5173 e use **Entrar como Marina**. A API aplica as migrations e o seed ao subir. A senha de todas as contas fictícias é `rotta2026`.

**Sem .NET nem Docker:** `npm run dev:simulada` roda só o front, com a API simulada no navegador.

## Como rodar

Detalhes de cada parte.

```bash
npm install
npm run dev:simulada          # sem backend: API simulada no navegador (MSW)
npm run dev                   # com backend: precisa da API local rodando (veja abaixo)
```

Abra http://localhost:5173. O front tem três modos, escolhidos por variáveis de ambiente (`VITE_*`, lidas no build):

| Modo | Como | API | Atalhos e seletor de papel |
| --- | --- | --- | --- |
| Produção | `npm run build` | Real, em `/api` | Não aparecem |
| Desenvolvimento | `npm run dev` (`.env.development`) | Real: o Vite encaminha `/api` para `https://localhost:7210` | Aparecem |
| Simulado, plano B da banca | `npm run dev:simulada` ou `npm run build:simulada` (`.env.simulada`) | MSW no navegador, com os dados de `src/mocks/dados.ts` | Aparecem |

O build de produção não leva nada da API simulada: nem o código, nem o `mockServiceWorker.js`, nem a senha da demonstração.

Outros comandos:

| Comando | O que faz |
| --- | --- |
| `npm run build` | Confere os tipos e gera a versão de produção em `dist/` |
| `npm run build:simulada` | Gera a versão com a API simulada (plano B), em `dist/` |
| `npm run lint` | Roda o oxlint |
| `npm run preview` | Serve a versão de produção localmente |

### Backend (API)

Precisa do SDK do .NET 10 e do Docker.

```bash
docker compose up -d          # PostgreSQL 17 local, porta 5432
cd api
dotnet tool restore           # instala o dotnet-ef da pasta
dotnet user-secrets set "ConnectionStrings:Rotta"   "Host=localhost;Port=5432;Database=rotta;Username=rotta;Password=rotta_local"   --project src/Rotta.Api      # só na primeira vez
dotnet run --project src/Rotta.Api --launch-profile https
```

A API sobe em https://localhost:7210 (e http://localhost:5260), e `GET /saude` responde `ok`. O front em `npm run dev` fala com ela pelo HTTPS: os cookies saem com `Secure`, e o antiforgery recusa requisição sem HTTPS. Na primeira vez, rode `dotnet dev-certs https` se ainda não houver certificado de desenvolvimento. Em desenvolvimento, ela aplica as migrations e o seed de demonstração ao subir: as mesmas organizações, pessoas, projetos, marcos e entregas fictícios do protótipo, com o "hoje" fixo em 01/12/2026. O seed só roda nos ambientes `Development` e `Demonstracao`, com `Banco:SeedDemonstracao=true`, e nunca duplica dados. Ele também cria as contas de Marina, Rafael, Júlia, Carlos, Helena e Otávio com a senha de `Banco:SenhaDemonstracao` (`rotta2026` em desenvolvimento), guardada só como hash.

O login usa sessão em cookie (`HttpOnly`, `Secure`, `SameSite=Strict`) e proteção CSRF em toda rota que altera dados: primeiro `GET /api/antiforgery`, depois o valor do cookie `XSRF-TOKEN` no cabeçalho `X-XSRF-TOKEN`. Detalhes em `docs/adr/2026-12-09-sessao-em-cookie.md`.

**Isolamento.** O que cada pessoa enxerga é decidido num lugar só: os filtros globais do `RottaDbContext`, a partir da sessão (`IContextoUsuario`). A gestão vê os projetos do seu instituto, o pesquisador os projetos em que participa e o representante os da sua empresa. Sem sessão, nada é visível. Os testes ficam em `api/tests/Rotta.Api.Tests/IsolamentoTests.cs`, e o merge no `main` exige o CI verde.

**Auditoria.** Envio de evidência, aprovação, devolução, comentário, convite e criação de projeto ou entrega gravam um evento no mesmo `SaveChanges` da ação, sem depender de cada rota lembrar (`AuditoriaAutomatica`). A tabela `eventos_auditoria` só aceita inserção: um gatilho no banco recusa `UPDATE`, `DELETE` e `TRUNCATE`.

**Decisão e comentários.** `POST /api/entregas/{id}/decisao` (`{"decisao": "aprovar" | "devolver", "comentario": "..."}`) é só do representante da empresa do projeto, com a entrega aguardando aprovação; devolver exige motivo. `POST /api/entregas/{id}/comentarios` vale para quem enxerga o projeto. A entrega tem controle de concorrência (coluna `xmin` do PostgreSQL): se duas decisões chegam ao mesmo tempo, só a primeira passa e a outra recebe `409`.

**Evidências.** `POST /api/entregas/{id}/evidencias` recebe `multipart/form-data` com `arquivo` e `descricao`. Só o pesquisador do projeto envia, e só em entrega planejada, em execução ou devolvida. O arquivo tem até 20 MB, e o tipo (PDF, PNG, JPG, DOCX ou XLSX) é conferido pelo conteúdo, não só pela extensão. O nome guardado é gerado pelo servidor. O download sai só por `GET /api/evidencias/{id}/arquivo`, para quem enxerga o projeto. Em desenvolvimento, os arquivos ficam em disco (`Armazenamento__Pasta`). No ambiente publicado, ficam no bucket privado do Supabase (`Armazenamento__Provedor=Supabase`, `Supabase__Url`, `Supabase__ChaveSecreta`). As evidências do seed abrem um PDF fictício gerado na hora.

**Gestão e convites.** Só a gestão do PMO cria projetos (`POST /api/projetos`) e entregas (`POST /api/projetos/{id}/entregas`), vê a organização (`GET /api/organizacao`) e convida pessoas (`POST /api/organizacao/convites`). Os outros papéis recebem `403`. O MVP não envia e-mail: o convite gera um link `/convite#<token>` para a gestora repassar. O token tem 256 bits e o banco guarda só o hash dele. "Copiar link novo", em Organização, troca o link, e o anterior deixa de valer. Na tela **Aceitar convite**, a pessoa cria a conta (`POST /api/convites/aceite`, rota anônima com antiforgery e o limite de tentativas do login) e depois entra com o e-mail do convite. O convite vale por 7 dias e só pode ser usado uma vez. Convidar um e-mail que já tem conta ou convite pendente responde `409`. Na API simulada, o aceite só funciona na mesma aba, porque recarregar a página apaga o estado dela.

A string de conexão e as chaves vão em user secrets ou em variáveis de ambiente (`ConnectionStrings__Rotta`), nunca no `appsettings.json`. A senha acima vale só para o contêiner local. Para fixar o "hoje" das regras de prazo, defina `Relogio__DataReferencia=AAAA-MM-DD`.

| Comando (dentro de `api/`) | O que faz |
| --- | --- |
| `dotnet test Rotta.slnx` | Testes de domínio e da API. Os da API sobem um PostgreSQL num contêiner (Testcontainers), então o Docker precisa estar aberto |
| `dotnet ef migrations add <Nome> --project src/Rotta.Infrastructure --startup-project src/Rotta.Api --output-dir Dados/Migracoes` | Cria uma migration |
| `dotnet ef database update --project src/Rotta.Infrastructure --startup-project src/Rotta.Api` | Aplica as migrations no banco local |
| `docker compose down -v` | Apaga o banco local; na próxima subida da API, ele volta com o seed |

| Pasta | Camada |
| --- | --- |
| `api/src/Rotta.Api` | HTTP: rotas, ProblemDetails, cabeçalhos de segurança |
| `api/src/Rotta.Application` | Casos de uso e interfaces (como `IRelogio`) |
| `api/src/Rotta.Domain` | Entidades e regras, sem dependência de framework |
| `api/src/Rotta.Infrastructure` | Banco, arquivos e relógio |

### Testes de ponta a ponta

`npm run e2e` roda o fluxo da demo inteiro (CLAUDE.md, seção 6) com o Playwright, em `e2e/`. O fluxo vai do login de Marina à aprovação de Carlos, inclui a prova de isolamento com Helena e passa o axe-core em cada tela, que precisa ter 0 violações. O comando sobe sozinho:

- a API em HTTPS, num banco **separado e limpo** (`rotta_e2e`, apagado a cada rodada e recriado com o seed);
- o build de produção do front, sem API simulada nem modo demonstração, servido pelo `vite preview` com `/api` encaminhado para a API.

Precisa do PostgreSQL do `docker-compose.yml` no ar e do certificado de desenvolvimento do .NET (`dotnet dev-certs https`). No Windows, os testes usam o Chrome instalado; no CI, o Chromium do Playwright (`npx playwright install chromium`). Para outro banco, defina `E2E_CONEXAO`. Se um teste falhar, a captura e o trace ficam em `test-results/`.

O CI (`.github/workflows/ci.yml`) roda em todo PR: build e testes do backend, lint e build do front, os testes de ponta a ponta e a verificação do contrato da API.

## Como usar a demonstração

1. Na tela de entrada, use os atalhos **Entrar como Marina**, **Rafael** ou **Carlos** (só nos modos com `VITE_MODO_DEMO=true`). Também dá para entrar com e-mail e senha: `marina@instituto.exemplo`, `rafael@instituto.exemplo`, `carlos@empresa.exemplo` e, para a prova de isolamento, `helena@empresa.exemplo`, todos com a senha `rotta2026` (contas fictícias do seed).
2. Com a sessão aberta, o seletor **Modo demonstração**, no topo, troca de papel sem sair da página. A troca é um login de verdade com a conta escolhida, não um id trocado no navegador.
3. Cada papel vê só o que lhe cabe. Marina (gestora do PMO) vê tudo, Rafael (pesquisador) vê os projetos em que participa e Carlos (empresa parceira) vê os projetos da empresa dele.
4. O protótipo abre sempre no tema claro. O ícone de lua ou sol no topo troca para o escuro e de volta, e a escolha fica guardada no navegador.
5. Com a API real, os dados ficam no banco. No modo simulado, recarregar a página volta os dados ao estado inicial; para trocar de papel sem perder o que foi feito, use o seletor.
6. Na entrega, **Abrir arquivo** mostra a evidência e permite baixar, sempre pelo endpoint autorizado da API. As de exemplo são PDFs fictícios gerados na hora.
7. A gestora cadastra entregas pelo botão **Nova entrega**, no marco escolhido do projeto.

O "hoje" dos prazos vem do servidor (`GET /api/sessao`). Em desenvolvimento e na demonstração ele é fixo em **01/12/2026** (`Relogio:DataReferencia` na API; `HOJE_DEMO` em `src/mocks/dados.ts` no modo simulado), para que prazos como "vence em 61 dias" sejam os mesmos em toda apresentação.

### Simular estados de tela

No modo simulado, acrescente `?estado=` à URL de qualquer tela com dados:

| Valor | Efeito |
| --- | --- |
| `?estado=carregando` | A tela fica em carregamento |
| `?estado=vazio` | As listas voltam vazias |
| `?estado=erro` | A API simulada responde com erro |

Exemplo: http://localhost:5173/projetos?estado=vazio

## Publicação e mapa do código

O ambiente da banca tem três partes (`docs/adr/2026-12-11-hospedagem-da-api.md`):

| Parte | Onde | Como publica |
| --- | --- | --- |
| Front | Vercel, projeto `rotta` (time `maiatech`) | A cada push na `main`. `vercel.json` encaminha `/api/*` para a API e o resto para o `index.html` |
| API | Render, serviço `rotta-api` (`render.yaml`, imagem de `api/Dockerfile`) | A cada push na `main` que mexe em `api/src` |
| Banco e arquivos | Supabase, projeto `rotta-demo` (São Paulo) | A API aplica as migrations e o seed ao subir |
| Plano B | Vercel, projeto `rotta-plano-b` | O mesmo front com `VITE_API_SIMULADA=true`, sem depender da Render nem do Supabase |

No front da banca, as variáveis da Vercel são `VITE_MODO_DEMO=true` e `VITE_SENHA_DEMO`. No plano B, também `VITE_API_SIMULADA=true`.

**Antes da banca:**
1. Abra o site uns 2 minutos antes e entre com uma conta: a Render dorme depois de 15 minutos sem uso e leva cerca de 1 minuto para acordar.
2. O Supabase gratuito pausa depois de 1 semana sem uso. Abra o site na semana da apresentação.
3. Deixe o endereço do plano B aberto numa aba, para usar se a rede ou a hospedagem falharem.

**Reiniciar a demonstração.** O fluxo da demo muda os dados (a entrega vai para aprovação e é aprovada). Para ensaiar de novo:
1. rode `scripts/reiniciar-demo.sql` no SQL Editor do projeto `rotta-demo`;
2. reinicie o serviço `rotta-api` na Render (Manual Deploy, Restart service). Na subida, a API recria as tabelas e o seed.

**Testes contra o ambiente publicado:** `E2E_URL=https://<endereço-da-vercel> npm run e2e`. Eles mudam os dados, então reinicie a demonstração depois.

Antes de enviar para a `main`, rode `npm run build`.

**Mapa do código.** `graphify update .` gera o grafo em `graphify-out/`. A pasta fica fora do repositório; o resumo `GRAPH_REPORT.md` mostra os módulos e as ligações principais.

## Estrutura

```
src/
  components/      componentes compartilhados (botão, selo de estado, cartão, tabela...)
  domain/          tipos e regras de estado (atrasada, estado do marco)
  features/        uma pasta por domínio (projetos, entregas, relatorio, organizacao, sessao)
  lib/             API, datas, tema
  mocks/           API REST simulada com MSW e os dados fictícios
  styles/          tokens.css (direção Trajetória) e Tailwind
```

A API simulada (`src/mocks/handlers.ts`) tem a mesma forma da API real (`docs/api/openapi.yaml`). Ela só entra com `VITE_API_SIMULADA=true`, para desenvolver sem backend e como plano B da banca.

## Documentação

- `PRODUCT.md`: contexto de produto.
- `docs/api/openapi.yaml`: contrato da API.
- `docs/adr/`: decisões de arquitetura:
  - banco e arquivos no Supabase;
  - sessão em cookie e `SameSite`;
  - hospedagem da API.
- `docs/lgpd.md`: dados pessoais guardados, para quê, onde e por quanto tempo.
- `docs/design/`:
  - direção visual;
  - referências;
  - componentes compartilhados.
- `docs/diario/`: diário de cada sessão.

## Stack

- **Front:** React, Vite, TypeScript estrito, React Router, TanStack Query, MSW, React Hook Form com Zod, Tailwind CSS 4, Radix UI e Lucide.
- **Backend:**
  - ASP.NET Core (.NET 10), com ASP.NET Core Identity;
  - EF Core com Npgsql, sobre PostgreSQL 17;
  - testes com xUnit e Testcontainers.
- **Ponta a ponta:** Playwright com axe-core.
