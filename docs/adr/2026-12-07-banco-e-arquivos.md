# ADR: banco e arquivos de evidência no Supabase

- **Data:** 07/12/2026
- **Estado:** aceita
- **Decisão de:** humano (equipe), registrada a partir da issue #49

## Contexto

O MVP usa PostgreSQL com EF Core (provedor Npgsql). As opções de hospedagem eram o Neon e o Supabase, as duas com plano gratuito.

Além do banco, o MVP precisa de um armazenamento **privado** para os arquivos de evidência:
- até 20 MB por arquivo;
- download só pela API, nunca por URL pública.

## Decisão

**Supabase para as duas coisas:** o PostgreSQL gerenciado e o Storage, num bucket privado, para as evidências.

O Supabase é usado só como **banco e armazenamento**. A autenticação continua no ASP.NET Core Identity, com sessão em cookie, e as regras de acesso continuam na API. Não usamos o Supabase Auth, as APIs automáticas (PostgREST) nem o acesso direto do navegador ao banco ou ao Storage.

## Motivos

- Um serviço só para o banco e os arquivos: menos contas, menos segredos e menos pontos de falha no prazo da banca.
- O Neon é só banco. Escolhê-lo exigiria um terceiro serviço para os arquivos.
- Os buckets do Supabase são privados por padrão e aceitam limite de tamanho e de tipo de arquivo por bucket.

## Limites do plano gratuito

Conferidos em 07/12/2026 em https://supabase.com/pricing e https://supabase.com/docs/guides/platform/billing-on-supabase.

| Item | Limite | Situação no MVP |
| --- | --- | --- |
| Banco | 500 MB por projeto | Folgado: dados de demonstração e piloto pequeno |
| Arquivos | 1 GB | Folgado para a demonstração. Acompanhar no piloto |
| Upload | 50 MB por arquivo | O nosso limite é 20 MB, validado na API |
| Tráfego de saída | 5 GB (mais 5 GB em cache) | Folgado para a demonstração |
| Projetos ativos | 2 | Demonstração e desenvolvimento |
| **Pausa por inatividade** | **Projetos gratuitos são pausados depois de 1 semana sem uso** | **Risco para a banca (ver abaixo)** |

## Como a API se conecta

Conferido em 07/12/2026 em https://supabase.com/docs/guides/database/connecting-to-postgres.

- **Conexão da API**, um servidor que fica no ar:
  - se a hospedagem da API tiver IPv6, use a **conexão direta** (`db.<ref>.supabase.co:5432`). No plano gratuito, ela só funciona por IPv6;
  - se a hospedagem só tiver IPv4, use o **pooler compartilhado em modo sessão** (`aws-<n>-<regiao>.pooler.supabase.com:5432`, usuário `postgres.<ref>`). É o que a documentação recomenda para servidores que ficam no ar em redes só IPv4. Ele aceita prepared statements, então o Npgsql funciona sem ajuste.
- **Modo transação** (porta 6543): não usar. É para serverless e não aceita prepared statements nem estado de sessão.
- **Migrations:** rodam pela mesma conexão de sessão ou pela direta, nunca pelo modo transação.
- **SSL obrigatório:** `SSL Mode=Require` na string do Npgsql. No painel, ligue a opção que recusa conexões sem SSL. Se der tempo, use `VerifyFull` com o certificado raiz do projeto.
- **Senha da string de conexão:** caracteres reservados precisam de escape.
- **Segredos:** a string de conexão e as chaves do Supabase ficam em variáveis de ambiente da hospedagem da API. Nunca no repositório nem no front.

A escolha entre a conexão direta e o pooler em modo sessão depende da hospedagem da API (issue #50).

## Arquivos de evidência

- Um bucket privado, `evidencias`, com:
  - limite de tamanho de 20 MB;
  - tipos permitidos: PDF, PNG, JPEG, DOCX e XLSX.
- O nome do objeto é gerado pela API. O nome original do arquivo fica só no banco.
- **Só a API fala com o Storage.** O navegador nunca recebe chave, caminho ou URL do bucket. O download passa por `GET /api/evidencias/{id}/arquivo`, que confere a permissão e repassa o conteúdo.
- O código acessa o Storage por uma interface (`IArmazenamentoArquivos`):
  - disco local no desenvolvimento e nos testes;
  - Supabase Storage na demonstração e no piloto.
- **Autenticação no Storage (decidido na #57, 09/12/2026):** a API usa a API REST do Storage (`storage/v1/object/...`) com a chave secreta do projeto nos cabeçalhos `apikey` e `Authorization: Bearer`. Não usamos o endpoint compatível com S3: ele pediria um segundo par de credenciais e um SDK a mais. A chave secreta ignora as regras de acesso do Supabase, então:
  - existe só no servidor, em variável de ambiente (`Supabase__ChaveSecreta`), com `Supabase__Url`, `Supabase__Bucket` e `Armazenamento__Provedor=Supabase`;
  - o bucket não tem nenhuma política pública, e a API não gera URL pública nem assinada;
  - a gravação usa `x-upsert: false`, para uma chave nunca sobrescrever outro arquivo.

## Riscos e mitigação

| Risco | Mitigação |
| --- | --- |
| O projeto pausa por 1 semana sem uso e a demo não sobe na banca | Usar o ambiente de demonstração no ensaio de 20/12. Antes da banca, abrir o painel do Supabase e confirmar que o projeto está ativo. Se o projeto pausar perto de 22/12, avaliar um plano pago por um mês ou uma chamada periódica de saúde, decidida pelo humano |
| Conexão direta falha porque a hospedagem não tem IPv6 | Usar o pooler em modo sessão, que tem IPv4 em todos os planos |
| Chave de serviço vaza | Só em variável de ambiente da API. Trocar a chave se aparecer em log ou repositório |
| Limite de 1 GB de arquivos no piloto | Acompanhar o uso; os arquivos ficam atrás de uma interface e podem mudar de serviço |
| Dependência de um fornecedor | O banco é PostgreSQL comum, com migrations do EF Core; dá para levar a outro serviço sem mudar o código. O Storage fica atrás de uma interface |

## Consequências

- O `docker-compose.yml` sobe um PostgreSQL local na mesma versão principal do projeto no Supabase. Antes da #52, confira a versão no painel.
- Os testes de integração usam PostgreSQL em contêiner, nunca o Supabase.
- A #57 implementou o `IArmazenamentoArquivos` com o disco local e com o Supabase Storage (`ArmazenamentoSupabase`).
- A #50 escolhe a hospedagem da API, e com ela a forma de conexão.
