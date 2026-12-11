# ADR: hospedagem da API na Render

- **Data:** 11/12/2026
- **Estado:** aceita
- **Decisão de:** humano (issue #50), com a recomendação da equipe técnica
- **Vale para:** o ambiente de demonstração da banca. A fase de piloto revê esta decisão.

## Contexto

A API ASP.NET Core precisa de um lugar para rodar na banca de 22/12/2026. O banco e os arquivos já estão no Supabase (`2026-12-07-banco-e-arquivos.md`), e o front, na Vercel. As opções eram Azure App Service, Render e Railway.

O que pesou:

- custo zero até a banca;
- deploy a partir do GitHub, sem passo manual a cada mudança;
- HTTPS pronto;
- uma forma de conexão com o Supabase que funcione sem ajuste.

## Decisão

**Render, plano gratuito, com a API num contêiner Docker** (`api/Dockerfile`), descrita em `render.yaml` (Blueprint). Cada push na `main` que mexe em `api/src` publica uma versão nova.

| Opção | Custo | Limites | Partida a frio |
| --- | --- | --- | --- |
| **Render (escolhida)** | Gratuito | 512 MB de RAM e 0,1 CPU. Dorme depois de cerca de 15 minutos sem requisição. Saída só por IPv4 | Cerca de 1 minuto para acordar |
| Railway | Crédito de teste; depois, plano pago (em torno de US$ 5 por mês) | Sem plano gratuito permanente | Não dorme |
| Azure App Service F1 | Gratuito | 60 minutos de CPU por dia, sem "always on" | Dorme; o B1, pago, resolve |

Os números vêm da documentação dos provedores em dezembro de 2026 e podem mudar. Confira antes da banca.

### Conexão com o Supabase

A Render só sai por IPv4, e a conexão direta do Supabase no plano gratuito só aceita IPv6. Por isso a API usa o **pooler em modo sessão** (porta 5432), como o ADR do banco prevê para esse caso:

```text
Host=aws-<n>-sa-east-1.pooler.supabase.com;Port=5432;Database=postgres;Username=postgres.<ref>;Password=<senha>;SSL Mode=Require
```

Nunca use o modo transação (porta 6543), que não aceita prepared statements. A API desliga a tentativa de criptografia GSS do Npgsql (`DependencyInjection.StringDeConexao`), que custaria uma ida e volta a mais a cada conexão nova.

### Mesmo site, por um rewrite

A Vercel encaminha `/api/*` para `https://rotta-api-115l.onrender.com/api/*` (`vercel.json`). Para o navegador, existe um domínio só: o cookie de sessão é primário, o `SameSite=Strict` funciona e não é preciso abrir CORS (`2026-12-09-sessao-em-cookie.md`).

### HTTPS e IP do cliente atrás de dois proxies

O caminho é navegador, Vercel, borda da Render e API. O HTTPS termina na borda; a API recebe HTTP. Com `Proxy__Saltos=2`, a API confia nos cabeçalhos `X-Forwarded-Proto` e `X-Forwarded-For` desses dois saltos (`Seguranca/Proxy.cs`):

- o esquema vira `https`, então o cookie `Secure`, o antiforgery e o HSTS funcionam;
- o limite de tentativas do login conta pelo IP de quem abriu a página, não pelo IP da Vercel;
- só os dois últimos saltos são lidos, então um IP inventado pelo cliente no começo do cabeçalho não muda nada.

A API não redireciona HTTP para HTTPS sozinha atrás do proxy: a borda da Render já faz isso, e a verificação de saúde (`/saude`) chega por HTTP dentro da rede da Render.

Os testes em `ProxyTests` provam o cookie `Secure` e o HSTS pelo proxy, a verificação de saúde por HTTP e o limite de login por pessoa.

### Configuração

Os valores fixos estão no `render.yaml`. Estes quatro são preenchidos no painel da Render, porque o repositório é público:

| Variável | O que é |
| --- | --- |
| `ConnectionStrings__Rotta` | A string do pooler acima, com a senha do banco |
| `Supabase__Url` | `https://<ref>.supabase.co` |
| `Supabase__ChaveSecreta` | A chave secreta do projeto (Project Settings, API Keys) |
| `Banco__SenhaDemonstracao` | A senha das contas fictícias do seed |

## Consequências

- **Partida a frio na banca.** Abra o site uns 2 minutos antes da apresentação e entre com uma conta, para a API acordar. O plano B (API simulada, #63) cobre o caso de a Render não responder.
- **Latência.** A Render não tem região na América do Sul. A API fica em Virginia (EUA) e o banco em São Paulo, então cada consulta ao banco leva umas centenas de milissegundos a mais. Para a demo, isso é aceitável. No piloto, banco e API devem ficar na mesma região.
- **Acesso direto à Render.** Quem chamar `rotta-api-115l.onrender.com` sem passar pela Vercel pula um salto, e aí consegue escolher o IP que o limite de login enxerga. O isolamento, a sessão e o antiforgery não mudam com isso. No piloto, a API deve aceitar só requisições da Vercel (cabeçalho secreto ou rede privada).
- **Seed na subida.** No ambiente `Demonstracao`, a API aplica as migrations e o seed ao subir, e não duplica nada se o banco já tiver dados. Para recomeçar a demo do zero, apague as tabelas no Supabase e reinicie o serviço.
- **O Supabase gratuito pausa** depois de 1 semana sem uso. Abra o site na semana da banca.
