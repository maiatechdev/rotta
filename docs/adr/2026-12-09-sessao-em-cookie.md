# ADR: sessão em cookie, SameSite=Strict e antiforgery global

- **Data:** 09/12/2026
- **Estado:** aceita
- **Decisão de:** equipe técnica, a partir das regras do `CLAUDE.md` (seção 8) e da issue #53

## Contexto

O protótipo identificava a pessoa pelo cabeçalho `X-Usuario`, enviado pelo navegador. No MVP, a identidade precisa vir só do servidor. As opções eram um JWT guardado no navegador ou uma sessão em cookie.

O front (Vercel) e a API ficam no mesmo site: a Vercel encaminha `/api/*` para a API. Para o navegador, existe um domínio só.

## Decisão

1. **Sessão em cookie do ASP.NET Core Identity**, chamado `rotta.sessao`: `HttpOnly`, `Secure` e `SameSite=Strict`. Ele vale por 8 horas e se renova com o uso. Nenhum token fica em `localStorage` ou `sessionStorage`.
2. **SameSite=Strict, não Lax.** Hoje nenhum fluxo precisa chegar logado por um link externo. O link do convite (#61) abre a tela de aceite, e ela pede login ou cadastro de qualquer jeito. Se algum fluxo passar a precisar de `Lax`, este ADR é revisto.
3. **Antiforgery global.** Toda requisição `POST`, `PUT`, `PATCH` ou `DELETE`, inclusive o login e o logout, precisa do cabeçalho `X-XSRF-TOKEN`.
   - O valor vem do cookie legível `XSRF-TOKEN`, entregue por `GET /api/antiforgery`.
   - A validação é um middleware (`UseAntiforgeryGlobal`), não um atributo por endpoint.
   - Sem token válido, a resposta é `400` e nada muda.
   - O token está preso à identidade: depois do login, o front busca um novo.
4. **Seguro por padrão.** Toda rota exige sessão (política de fallback). Só `GET /saude`, `GET /api/antiforgery` e `POST /api/sessao` são anônimas. Sem sessão, até uma rota inexistente responde `401`, para não revelar quais rotas existem.
5. **Limite de tentativas no login:** 5 por minuto por IP, ajustável em `Login:TentativasPorMinuto`. Depois disso, a resposta é `429` com `Retry-After`. Senha errada e e-mail inexistente recebem a mesma resposta, e o tempo de resposta também é parecido, porque o servidor calcula um hash fictício quando o e-mail não existe.
6. **Sem bloqueio de conta (lockout) no MVP.** Com as contas da demonstração compartilhadas na banca, um bloqueio acidental derrubaria o ensaio. O limite por IP cobre o ataque de força bruta simples. O bloqueio volta na fase de piloto.
7. **Senha:** hash do Identity (PBKDF2), com no mínimo 8 caracteres e sem exigência de símbolos. Seguimos o NIST SP 800-63B, que privilegia o comprimento.

## Por que não JWT no navegador

- Um token legível pelo JavaScript da página fica exposto a qualquer XSS. O cookie `HttpOnly` não é lido por script.
- No mesmo site, o cookie é primário: não é preciso abrir CORS.
- O preço é a proteção CSRF, resolvida pelo antiforgery global e pelo `SameSite=Strict`.

## Consequências

- O front (#59) passa a mandar `credentials: 'include'` e o cabeçalho `X-XSRF-TOKEN`, e busca o token de novo depois do login.
- **Em desenvolvimento**, o cookie `Secure` funciona em `http://localhost`, porque os navegadores tratam `localhost` como contexto seguro. Os testes usam HTTPS.
- **Se a API for para outro domínio** sem o rewrite da Vercel, o cookie vira de terceiro (`SameSite=None`), e é preciso um novo ADR antes.
- Quem tem vínculo com mais de uma organização entra no primeiro vínculo, com o instituto antes da empresa. A troca de organização fica para o piloto.

## Testes que provam a regra

| Regra | Teste (`api/tests/Rotta.Api.Tests/SessaoTests.cs`) |
| --- | --- |
| Cookie `HttpOnly`, `Secure`, `SameSite=Strict` | `Cookie_de_sessao_sai_com_HttpOnly_Secure_e_SameSite_Strict` |
| Sem token: `400` e nada muda | `Login_sem_token_antiforgery_responde_400_e_nao_cria_sessao`, `Logout_sem_token_antiforgery_responde_400_e_a_sessao_continua` |
| Token preso à sessão | `Token_de_antes_do_login_nao_vale_depois_dele` |
| Sem sessão: `401` | `Rota_protegida_sem_sessao_responde_401_em_ProblemDetails` |
| `X-Usuario` ignorado | `Cabecalho_X_Usuario_nao_identifica_ninguem` |
| Mesma resposta para e-mail inexistente | `Senha_errada_e_email_inexistente_tem_a_mesma_resposta` |
| `429` depois do limite | `LimiteDeLoginTests.Depois_de_muitas_tentativas_erradas_o_login_responde_429` |
| Senha só como hash | `Senhas_ficam_so_como_hash_do_Identity` |

Os três testes de antiforgery foram conferidos com a proteção desligada: os três falham.

## Adendo de 15/12/2026: chaves do Data Protection no banco (#90)

O cookie de sessão e o token antiforgery são cifrados com as chaves do Data Protection do ASP.NET. Por padrão, essas chaves ficam no disco. Na Render o disco do contêiner some quando a API dorme ou é publicada de novo, e então as chaves mudam e todas as sessões caem.

- **Decisão:** guardar as chaves no PostgreSQL (`PersistKeysToDbContext`, tabela `data_protection_keys`), com o nome de aplicação fixo `rotta`.
- **Proteção da tabela:** RLS ligado e nenhuma política. A API REST automática do Supabase não lê a tabela, mesmo que alguém conceda acesso ao papel `anon` por engano. A API é dona da tabela e não passa pelo RLS.
- **Limite conhecido:** as chaves não são cifradas em repouso por um segredo à parte. Quem tem a senha do banco consegue forjar uma sessão, mas essa pessoa já tem acesso a todos os dados. Na fase de piloto, avaliar `ProtectKeysWith...` com um segredo fora do banco.
- **Reinício da demo:** o `scripts/reiniciar-demo.sql` apaga as chaves junto com o esquema. Depois dele, todo mundo entra de novo, como já acontecia.

| Regra | Teste (`api/tests/Rotta.Api.Tests/ChavesDataProtectionTests.cs`) |
| --- | --- |
| As chaves ficam no banco | `As_chaves_ficam_no_banco` |
| Sessão e token de uma instância valem numa instância nova | `Sessao_e_token_de_uma_instancia_valem_na_instancia_nova` |
