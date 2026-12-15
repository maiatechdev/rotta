# Dados pessoais na Rotta (LGPD)

Inventário dos dados pessoais que o MVP guarda: o quê, para quê, onde e por quanto tempo. Vale para o código em `main` em 15/12/2026. Atualize este arquivo no mesmo PR que mudar o que é guardado.

> **Ambiente da banca:** só há pessoas fictícias do seed (Marina, Rafael, Júlia, Carlos, Helena e Otávio, com e-mails `*.exemplo`). Nenhum dado real do CIMATEC, da Ford ou de outra pessoa deve entrar nele.

## Quem é titular

- Pessoas das ICTs: gestão do PMO e pesquisadores.
- Pessoas das empresas parceiras: representantes da empresa.
- Pessoas convidadas que ainda não criaram conta: só o e-mail.

## O que é guardado

| Dado | Onde (tabela) | Para quê | Quem vê |
| --- | --- | --- | --- |
| Nome | `usuarios` | Mostrar quem é responsável, quem enviou, comentou ou decidiu | Quem enxerga o mesmo projeto, e a gestão do instituto |
| E-mail | `usuarios`, `contas` | Login e identificação da conta | A própria pessoa e a gestão do instituto (Organização) |
| Cargo e papel na organização | `vinculos` | Definir o que a pessoa pode fazer e ver | A gestão do instituto; o cargo aparece para quem enxerga o projeto |
| Senha | `contas` | Login | Ninguém: só o hash (PBKDF2, ASP.NET Core Identity) |
| E-mail e papel do convite | `convites` | Criar a conta pelo link | A gestão do instituto |
| Hash do token do convite | `convites` | Validar o link uma vez só | Ninguém: o token não é guardado, só o hash SHA-256 |
| Participação em projetos | `participacoes` | Definir quais projetos o pesquisador enxerga | A gestão do instituto |
| Autoria e data de evidências, comentários e decisões | `evidencias`, `comentarios`, `decisoes` | Prestação de contas: quem entregou, quem aprovou ou devolveu e quando | Quem enxerga o projeto |
| Texto de comentários e motivos de devolução | `comentarios`, `decisoes` | Conversa sobre a entrega | Quem enxerga o projeto |
| Arquivos de evidência | Bucket privado `evidencias` (Supabase); nome original em `evidencias` | Provar a entrega ao financiador | Quem enxerga o projeto, só pelo endpoint autorizado |
| Eventos de auditoria (quem fez o quê, quando) | `eventos_auditoria` | Histórico do projeto, relatório do financiador e rastreabilidade | Quem enxerga o projeto |

**Os arquivos de evidência podem conter dados pessoais de terceiros**, como fotos, atas e listas de presença. A Rotta não lê o conteúdo; quem envia responde pelo que envia.

## O que não é guardado

- **Senha em texto:** nunca, nem em log.
- **Cookie de sessão e token antiforgery:** ficam só no navegador. O servidor não grava sessão no banco.
- **Endereço IP:**
  - não vai para o banco;
  - o limite de tentativas de login usa o IP só em memória, numa janela de 1 minuto;
  - a hospedagem (Vercel e Render) registra IPs nos próprios logs de acesso.
- **Logs técnicos:** registram os comandos SQL sem os valores dos parâmetros. Não registram senha, cookie nem conteúdo de arquivo.
- **Rastreamento:** não há cookies de analytics nem de terceiros.

## Onde os dados ficam

| Parte | Serviço | Região |
| --- | --- | --- |
| Banco e arquivos | Supabase | São Paulo (sa-east-1) |
| API | Render | Virgínia, EUA |
| Front | Vercel | EUA (iad1) |

A API processa os dados nos EUA, e por isso há **transferência internacional** (LGPD, art. 33). No ambiente da banca, com dados fictícios, isso não pesa. Antes do piloto com pessoas reais, é preciso decidir: ou mover a API para o Brasil, ou registrar a base legal da transferência e as cláusulas dos provedores.

## Por quanto tempo

**Já implementado:**
- **Sessão:** 8 horas, renovada com o uso. Sair (`DELETE /api/sessao`) encerra na hora.
- **Convite:** vale 7 dias. Depois de usado ou vencido, o registro continua na tabela.

**Proposta para o piloto, ainda a decidir pela equipe:**
- **Pessoa e conta:** enquanto houver vínculo ativo com alguma organização.
- **Dados de projeto (evidências, decisões, comentários, auditoria):** pelo prazo que o financiador exige para guardar a prestação de contas. A EMBRAPII e a ANP têm regras próprias; o prazo de cada uma precisa ser confirmado.
- **Convites vencidos ou usados:** apagar depois de 90 dias.

O ambiente da banca é reiniciado com `scripts/reiniciar-demo.sql`, que apaga tudo e volta ao seed.

## Direitos dos titulares (art. 18) e pontos abertos

- **Acesso e correção:** hoje não existe tela para a pessoa ver ou corrigir o próprio cadastro. A correção é feita pela equipe, direto no banco. Fica para o piloto.
- **Exclusão:** apagar o usuário apaga a conta em cascata. Mas a auditoria só aceita inserção: um gatilho recusa `UPDATE` e `DELETE`. O evento guarda o id da pessoa e uma frase com o primeiro nome (por exemplo, "Carlos aprovou ..."). Antes do piloto, é preciso decidir:
  - anonimizar o nome no texto dos eventos;
  - ou justificar a guarda pela prestação de contas (art. 16, I: obrigação legal ou regulatória).
- **Encarregado (DPO) e base legal:** a definir com a ICT antes do piloto. A base mais provável é a execução de contrato (art. 7º, V), para quem participa do projeto.
- **Incidentes:** os segredos ficam só nos painéis da Render e da Vercel e em user secrets. Se vazarem:
  - troque a senha do banco e a chave secreta do Supabase;
  - registre o incidente no diário.
