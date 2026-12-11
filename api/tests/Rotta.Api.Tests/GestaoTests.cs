using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Rotta.Api.Tests.Infra;
using Rotta.Domain.Comum;
using Rotta.Domain.Organizacoes;
using Rotta.Infrastructure.Dados;
using Rotta.Infrastructure.Identidade;
using static Rotta.Api.Tests.Infra.Estado;

namespace Rotta.Api.Tests;

/// <summary>Novo projeto, nova entrega, organização e convites (#61). Só a gestão do PMO.</summary>
public class GestaoTests(FabricaComBanco fabrica) : IClassFixture<FabricaComBanco>
{
    private const string Senha = FabricaComBanco.SenhaDemo;
    private const string MensagemRepetido = "Esse e-mail já é de um membro ou já tem convite pendente.";

    // ── Apoio ────────────────────────────────────────────────────────────────────────────

    private static string Unico(string prefixo) => $"{prefixo}-{Guid.NewGuid():N}"[..(prefixo.Length + 9)];

    private async Task<ClienteRotta> ComoAsync(string pessoa)
    {
        var cliente = fabrica.NovoCliente();
        var email = pessoa switch
        {
            "carlos" or "helena" or "otavio" => $"{pessoa}@empresa.exemplo",
            "gestor-tres" => "gestor@tres.exemplo",
            _ => $"{pessoa}@instituto.exemplo",
        };
        if (pessoa == "gestor-tres") await CriarTerceiroInstitutoAsync();
        Esperado(HttpStatusCode.OK, await cliente.EntrarAsync(email, Senha));
        return cliente;
    }

    private async Task<ClienteRotta> AnonimoAsync()
    {
        var cliente = fabrica.NovoCliente();
        await cliente.BuscarTokenAsync();
        return cliente;
    }

    private static Task<HttpResponseMessage> PostarAsync(ClienteRotta cliente, string rota, object? corpo, bool comToken = true)
    {
        var requisicao = new HttpRequestMessage(HttpMethod.Post, rota) { Content = JsonContent.Create(corpo) };
        if (comToken) requisicao.Headers.Add("X-XSRF-TOKEN", cliente.TokenXsrf);
        return cliente.Http.SendAsync(requisicao);
    }

    private static object ProjetoValido(string? nome = null, string empresaNome = "Montadora Horizonte S.A.", string? email = null,
        object[]? marcos = null, string modelo = "EMBRAPII", string inicio = "2027-02-01", string fim = "2028-01-31",
        int trlAtual = 3, int trlMeta = 6, string prestacao = "2027-07-31") => new
    {
        modelo,
        nome = nome ?? Unico("Projeto de teste"),
        inicio,
        fim,
        trlAtual,
        trlMeta,
        proximaPrestacaoContas = prestacao,
        marcos = marcos ?? new object[]
        {
            new { titulo = "Levantamento de requisitos", prazo = "2027-04-30" },
            new { titulo = "Prova de conceito", prazo = "2027-10-31" },
        },
        empresaNome,
        emailConvite = email ?? $"{Unico("rep")}@empresa.exemplo",
    };

    private static object EntregaValida(string marcoId = "sol-m1", string responsavelId = "julia", string? titulo = null) => new
    {
        marcoId,
        titulo = titulo ?? Unico("Relatório de ensaio"),
        descricao = "Resultados dos ensaios de bancada.",
        responsavelId,
        prazo = "2027-03-15",
    };

    private async Task<int> ContarAsync<T>(Func<RottaDbContext, IQueryable<T>> consulta)
    {
        await using var db = fabrica.Contexto(new Como(null, null, null));
        return await consulta(db).CountAsync();
    }

    private async Task<List<(string Tipo, string Texto)>> EventosAsync(Func<Domain.Auditoria.EventoAuditoria, bool> filtro)
    {
        await using var db = fabrica.Contexto(new Como(null, null, null));
        return (await db.EventosAuditoria.IgnoreQueryFilters().AsNoTracking().ToListAsync())
            .Where(filtro).Select(e => (e.Tipo, e.Texto)).ToList();
    }

    private async Task<Convite> ConviteNoBancoAsync(string email)
    {
        await using var db = fabrica.Contexto(new Como(null, null, null));
        return await db.Convites.IgnoreQueryFilters().AsNoTracking().SingleAsync(c => c.Email == email);
    }

    private async Task<(string Id, string Token)> ConvidarAsync(ClienteRotta gestora, string email, string papel = "Pesquisador", string? empresaId = null)
    {
        var resposta = await PostarAsync(gestora, "/api/organizacao/convites", new { email, papel, empresaId });
        Esperado(HttpStatusCode.Created, resposta);
        var corpo = await ClienteRotta.JsonAsync(resposta);
        return (corpo.GetProperty("id").GetString()!, corpo.GetProperty("token").GetString()!);
    }

    private async Task<HttpResponseMessage> AceitarAsync(string? token, string nome = "Pessoa Convidada", string cargo = "Pesquisadora",
        string senha = "senha-forte-123", bool comToken = true)
    {
        using var anonimo = await AnonimoAsync();
        return await PostarAsync(anonimo, "/api/convites/aceite", new { token, nome, cargo, senha }, comToken);
    }

    /// <summary>Instituto Três, com gestor e conta própria, para provar o isolamento pela API.</summary>
    private async Task CriarTerceiroInstitutoAsync()
    {
        using var escopo = fabrica.Services.CreateScope();
        var db = escopo.ServiceProvider.GetRequiredService<RottaDbContext>();
        if (await db.Organizacoes.AnyAsync(o => o.Id == "ict-tres")) return;

        var ict = new Organizacao("ict-tres", "Instituto Três de Pesquisa", TipoOrganizacao.Instituto);
        db.Organizacoes.Add(ict);
        var gestor = new Usuario("gestor-tres", "Gestor Três", "gestor@tres.exemplo");
        gestor.Vincular(ict, Papel.GestorPMO, "Gestor do PMO");
        db.Usuarios.Add(gestor);
        await db.SaveChangesAsync();
        await PreparacaoBanco.CriarContasAsync(db, escopo.ServiceProvider.GetRequiredService<UserManager<ContaUsuario>>(), Senha);
    }

    // ── Novo projeto ─────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task Gestora_cria_projeto_com_marcos_e_convite_do_representante()
    {
        using var marina = await ComoAsync("marina");
        var email = $"{Unico("rep")}@horizonte.exemplo";

        var resposta = await PostarAsync(marina, "/api/projetos",
            ProjetoValido(nome: "  Bateria de estado sólido  ", empresaNome: "  montadora HORIZONTE s.a. ", email: email));

        Esperado(HttpStatusCode.Created, resposta);
        var projeto = await ClienteRotta.JsonAsync(resposta);
        Contrato.Valida("ProjetoDetalhe", projeto);
        var id = projeto.GetProperty("id").GetString()!;
        Assert.Equal($"/api/projetos/{id}", resposta.Headers.Location?.OriginalString);
        Assert.Equal("Bateria de estado sólido", projeto.GetProperty("nome").GetString());
        Assert.Equal("emp-horizonte", projeto.GetProperty("empresaId").GetString()); // a empresa existente, pelo nome
        Assert.Equal("Planejado", projeto.GetProperty("status").GetString());
        Assert.Equal("EMBRAPII", projeto.GetProperty("financiador").GetString());
        Assert.Equal(["marina"], projeto.GetProperty("participantesIds").EnumerateArray().Select(x => x.GetString()));
        var marcos = projeto.GetProperty("marcos").EnumerateArray().ToList();
        Assert.Equal(["Levantamento de requisitos", "Prova de conceito"], marcos.Select(m => m.GetProperty("titulo").GetString()));
        Assert.Equal([1, 2], marcos.Select(m => m.GetProperty("ordem").GetInt32()));
        Assert.All(marcos, m => Assert.Equal("Planejado", m.GetProperty("estado").GetString()));

        // Convite pendente para o representante, na empresa do projeto.
        var convite = await ConviteNoBancoAsync(email);
        Assert.Equal(Papel.RepresentanteEmpresa, convite.Papel);
        Assert.Equal("emp-horizonte", convite.EmpresaId);
        Assert.Equal("ict-exemplo", convite.InstitutoId);

        // Auditoria do projeto e do convite, na mesma gravação.
        var eventos = await EventosAsync(e => e.ProjetoId == id || e.Texto.Contains(email));
        Assert.Contains(("projeto.criado", "Marina criou o projeto \"Bateria de estado sólido\""), eventos);
        Assert.Contains(("convite.enviado", $"Marina convidou {email} como RepresentanteEmpresa"), eventos);

        // Visibilidade: a gestora e a empresa parceira enxergam; o pesquisador que não participa, não.
        Esperado(HttpStatusCode.OK, await marina.Http.GetAsync($"/api/projetos/{id}"));
        using var carlos = await ComoAsync("carlos");
        Esperado(HttpStatusCode.OK, await carlos.Http.GetAsync($"/api/projetos/{id}"));
        using var rafael = await ComoAsync("rafael");
        Esperado(HttpStatusCode.NotFound, await rafael.Http.GetAsync($"/api/projetos/{id}"));
        using var helena = await ComoAsync("helena");
        Esperado(HttpStatusCode.NotFound, await helena.Http.GetAsync($"/api/projetos/{id}"));
    }

    [Fact]
    public async Task Empresa_nova_e_criada_e_email_que_ja_tem_conta_nao_recebe_convite()
    {
        using var marina = await ComoAsync("marina");
        var empresa = Unico("Química Nova");
        var convitesAntes = await ContarAsync(db => db.Convites.IgnoreQueryFilters());

        var resposta = await PostarAsync(marina, "/api/projetos", ProjetoValido(modelo: "Genérico", empresaNome: empresa, email: "CARLOS@empresa.exemplo"));

        Esperado(HttpStatusCode.Created, resposta);
        var projeto = await ClienteRotta.JsonAsync(resposta);
        Assert.Equal("Genérico", projeto.GetProperty("financiador").GetString());
        Assert.Equal(empresa, projeto.GetProperty("empresaNome").GetString());
        Assert.NotEqual("emp-horizonte", projeto.GetProperty("empresaId").GetString());
        Assert.Equal(convitesAntes, await ContarAsync(db => db.Convites.IgnoreQueryFilters()));
    }

    public static TheoryData<string, object> ProjetosInvalidos => new()
    {
        { "Escolha o modelo do projeto: EMBRAPII ou Genérico.", ProjetoValido(modelo: "ANP") },
        { "Dê um nome com pelo menos 3 letras.", ProjetoValido(nome: "  ab ") },
        { "O fim precisa ser depois do início.", ProjetoValido(inicio: "2027-02-01", fim: "2027-01-31") },
        { "Informe as datas no formato AAAA-MM-DD.", ProjetoValido(inicio: "01/02/2027") },
        { "A prestação de contas não pode ser antes do início.", ProjetoValido(prestacao: "2027-01-01") },
        { "A meta não pode ser menor que o TRL atual.", ProjetoValido(trlAtual: 6, trlMeta: 4) },
        { "Use TRL de 1 a 9.", ProjetoValido(trlAtual: 0) },
        { "Use TRL de 1 a 9.", ProjetoValido(trlMeta: 10) },
        { "Inclua ao menos um marco.", ProjetoValido(marcos: []) },
        { "Descreva o marco 1 em poucas palavras.", ProjetoValido(marcos: [new { titulo = " ", prazo = "2027-04-30" }]) },
        { "O prazo do marco 1 precisa estar dentro do período do projeto.", ProjetoValido(marcos: [new { titulo = "Depois do fim", prazo = "2028-03-01" }]) },
        { "O prazo do marco 2 não pode ser antes do marco 1.", ProjetoValido(marcos: [new { titulo = "Segundo", prazo = "2027-09-01" }, new { titulo = "Primeiro", prazo = "2027-03-01" }]) },
        { "Informe a empresa parceira.", ProjetoValido(empresaNome: " ") },
        { "Informe o e-mail do representante, como nome@empresa.com.br.", ProjetoValido(email: "carlos-sem-arroba") },
    };

    [Theory]
    [MemberData(nameof(ProjetosInvalidos))]
    public async Task Projeto_com_dado_invalido_responde_422_e_nao_grava(string mensagem, object corpo)
    {
        using var marina = await ComoAsync("marina");
        var antes = await ContarAsync(db => db.Projetos.IgnoreQueryFilters());

        var resposta = await PostarAsync(marina, "/api/projetos", corpo);

        Esperado(HttpStatusCode.UnprocessableEntity, resposta);
        Assert.Equal(mensagem, await ClienteRotta.MensagemAsync(resposta));
        Assert.Equal(antes, await ContarAsync(db => db.Projetos.IgnoreQueryFilters()));
    }

    [Theory]
    [InlineData("rafael")]
    [InlineData("carlos")]
    public async Task Outros_papeis_nao_criam_projeto(string pessoa)
    {
        using var cliente = await ComoAsync(pessoa);
        var antes = await ContarAsync(db => db.Projetos.IgnoreQueryFilters());

        var resposta = await PostarAsync(cliente, "/api/projetos", ProjetoValido());

        Esperado(HttpStatusCode.Forbidden, resposta);
        Assert.Equal("Só a gestão do PMO cria projetos.", await ClienteRotta.MensagemAsync(resposta));
        Assert.Equal(antes, await ContarAsync(db => db.Projetos.IgnoreQueryFilters()));
    }

    // ── Nova entrega ─────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task Gestora_cria_entrega_e_o_responsavel_passa_a_ver_o_projeto()
    {
        using var julia = await ComoAsync("julia");
        Esperado(HttpStatusCode.NotFound, await julia.Http.GetAsync("/api/projetos/soldas")); // ainda não participa
        using var marina = await ComoAsync("marina");

        var resposta = await PostarAsync(marina, "/api/projetos/soldas/entregas", EntregaValida(titulo: "  Ensaio de fadiga  "));

        Esperado(HttpStatusCode.Created, resposta);
        var entrega = await ClienteRotta.JsonAsync(resposta);
        Contrato.Valida("Entrega", entrega);
        var id = entrega.GetProperty("id").GetString()!;
        Assert.Equal($"/api/entregas/{id}", resposta.Headers.Location?.OriginalString);
        Assert.Equal("Ensaio de fadiga", entrega.GetProperty("titulo").GetString());
        Assert.Equal("Planejada", entrega.GetProperty("estado").GetString());
        Assert.Equal("soldas", entrega.GetProperty("projetoId").GetString());
        Assert.Equal("sol-m1", entrega.GetProperty("marcoId").GetString());
        Assert.Equal("julia", entrega.GetProperty("responsavelId").GetString());
        Assert.Equal("2027-03-15", entrega.GetProperty("prazo").GetString());

        Assert.Contains(("entrega.criada", "Marina cadastrou \"Ensaio de fadiga\""), await EventosAsync(e => e.EntregaId == id));
        Esperado(HttpStatusCode.OK, await julia.Http.GetAsync("/api/projetos/soldas"));
        Esperado(HttpStatusCode.OK, await julia.Http.GetAsync($"/api/entregas/{id}"));
    }

    public static TheoryData<string, object> EntregasInvalidas => new()
    {
        { "Escolha um marco deste projeto.", EntregaValida(marcoId: "bat-m1") },
        { "Escolha um marco deste projeto.", EntregaValida(marcoId: "nao-existe") },
        { "Dê um título com pelo menos 3 letras.", EntregaValida(titulo: " ") },
        { "Escolha um pesquisador do instituto como responsável.", EntregaValida(responsavelId: "carlos") },
        { "Escolha um pesquisador do instituto como responsável.", EntregaValida(responsavelId: "marina") },
        { "Escolha um pesquisador do instituto como responsável.", EntregaValida(responsavelId: "ninguem") },
        { "Informe o prazo da entrega.", new { marcoId = "sol-m1", titulo = "Sem prazo", descricao = "", responsavelId = "julia" } },
        { "Use uma data entre 01/02/2027 e 17/12/2027.", new { marcoId = "sol-m1", titulo = "Fora do período", descricao = "", responsavelId = "julia", prazo = "2028-01-10" } },
    };

    [Theory]
    [MemberData(nameof(EntregasInvalidas))]
    public async Task Entrega_com_dado_invalido_responde_422_e_nao_grava(string mensagem, object corpo)
    {
        using var marina = await ComoAsync("marina");
        var antes = await ContarAsync(db => db.Entregas.IgnoreQueryFilters());

        var resposta = await PostarAsync(marina, "/api/projetos/soldas/entregas", corpo);

        Esperado(HttpStatusCode.UnprocessableEntity, resposta);
        Assert.Equal(mensagem, await ClienteRotta.MensagemAsync(resposta));
        Assert.Equal(antes, await ContarAsync(db => db.Entregas.IgnoreQueryFilters()));
    }

    [Theory]
    [InlineData("rafael")] // participa de baterias, mas não é gestão
    [InlineData("carlos")]
    [InlineData("helena")] // nem enxerga baterias: o 403 vem antes e não revela nada
    public async Task Outros_papeis_nao_criam_entrega(string pessoa)
    {
        using var cliente = await ComoAsync(pessoa);
        var antes = await ContarAsync(db => db.Entregas.IgnoreQueryFilters());

        var resposta = await PostarAsync(cliente, "/api/projetos/baterias/entregas", EntregaValida(marcoId: "bat-m1", responsavelId: "rafael"));

        Esperado(HttpStatusCode.Forbidden, resposta);
        Assert.Equal(antes, await ContarAsync(db => db.Entregas.IgnoreQueryFilters()));
    }

    [Theory]
    [InlineData("baterias")] // projeto de outro instituto
    [InlineData("nao-existe")]
    public async Task Gestor_de_outro_instituto_recebe_404_ao_criar_entrega(string projetoId)
    {
        using var gestor = await ComoAsync("gestor-tres");

        var resposta = await PostarAsync(gestor, $"/api/projetos/{projetoId}/entregas", EntregaValida(marcoId: "bat-m1", responsavelId: "rafael"));

        Esperado(HttpStatusCode.NotFound, resposta);
        Assert.Equal("Você não tem acesso a este projeto ou ele não existe.", await ClienteRotta.MensagemAsync(resposta));
    }

    // ── Organização ──────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task Gestora_ve_membros_do_instituto_e_das_empresas_e_convites_pendentes()
    {
        using var marina = await ComoAsync("marina");
        var email = $"{Unico("nova")}@instituto.exemplo";
        await ConvidarAsync(marina, email);

        var resposta = await marina.Http.GetAsync("/api/organizacao");

        Esperado(HttpStatusCode.OK, resposta);
        var organizacao = await ClienteRotta.JsonAsync(resposta);
        Contrato.Valida("Organizacao", organizacao);
        var membros = organizacao.GetProperty("membros").EnumerateArray().ToDictionary(m => m.GetProperty("id").GetString()!);
        Assert.Superset(new HashSet<string> { "marina", "rafael", "julia", "carlos", "helena", "otavio" }, membros.Keys.ToHashSet());
        Assert.DoesNotContain("gestor-tres", membros.Keys);
        Assert.Equal("Montadora Horizonte S.A.", membros["carlos"].GetProperty("organizacao").GetString());
        Assert.Equal("emp-horizonte", membros["carlos"].GetProperty("empresaId").GetString());

        // A gestora enxerga todos os projetos do instituto; Rafael, os que participa.
        var projetos = await ContarAsync(db => db.Projetos.IgnoreQueryFilters().Where(p => p.InstitutoId == "ict-exemplo"));
        Assert.Equal(projetos, membros["marina"].GetProperty("projetos").GetInt32());
        var deRafael = await ContarAsync(db => db.Participacoes.Where(p => p.UsuarioId == "rafael"));
        Assert.Equal(deRafael, membros["rafael"].GetProperty("projetos").GetInt32());

        var convite = organizacao.GetProperty("convites").EnumerateArray().Single(c => c.GetProperty("email").GetString() == email);
        Assert.Equal("Pesquisador", convite.GetProperty("papel").GetString());
    }

    [Fact]
    public async Task Convite_usado_ou_vencido_sai_da_lista()
    {
        using var marina = await ComoAsync("marina");
        var usado = $"{Unico("usado")}@instituto.exemplo";
        var vencido = $"{Unico("vencido")}@instituto.exemplo";
        var (_, token) = await ConvidarAsync(marina, usado);
        Esperado(HttpStatusCode.Created, await AceitarAsync(token));
        var (idVencido, _) = await ConvidarAsync(marina, vencido);
        await VencerAsync(idVencido);

        var organizacao = await ClienteRotta.JsonAsync(await marina.Http.GetAsync("/api/organizacao"));

        var emails = organizacao.GetProperty("convites").EnumerateArray().Select(c => c.GetProperty("email").GetString()).ToList();
        Assert.DoesNotContain(usado, emails);
        Assert.DoesNotContain(vencido, emails);
        Assert.Contains(usado, organizacao.GetProperty("membros").EnumerateArray().Select(m => m.GetProperty("email").GetString()));
    }

    [Theory]
    [InlineData("rafael")]
    [InlineData("carlos")]
    public async Task Outros_papeis_nao_veem_a_organizacao(string pessoa)
    {
        using var cliente = await ComoAsync(pessoa);
        Esperado(HttpStatusCode.Forbidden, await cliente.Http.GetAsync("/api/organizacao"));
    }

    [Fact]
    public async Task Gestor_de_outro_instituto_nao_ve_membros_nem_convites_do_exemplo()
    {
        using var marina = await ComoAsync("marina");
        var email = $"{Unico("isolado")}@instituto.exemplo";
        await ConvidarAsync(marina, email);
        using var gestor = await ComoAsync("gestor-tres");

        var organizacao = await ClienteRotta.JsonAsync(await gestor.Http.GetAsync("/api/organizacao"));

        Assert.Equal(["gestor-tres"], organizacao.GetProperty("membros").EnumerateArray().Select(m => m.GetProperty("id").GetString()));
        Assert.DoesNotContain(email, organizacao.GetProperty("convites").EnumerateArray().Select(c => c.GetProperty("email").GetString()));
    }

    // ── Convites ─────────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task Gestora_convida_e_recebe_o_link_uma_vez_so()
    {
        using var marina = await ComoAsync("marina");
        var email = $"{Unico("Convidada")}@Empresa.Exemplo";

        var resposta = await PostarAsync(marina, "/api/organizacao/convites", new { email, papel = "RepresentanteEmpresa", empresaId = "emp-vale" });

        Esperado(HttpStatusCode.Created, resposta);
        var corpo = await ClienteRotta.JsonAsync(resposta);
        Contrato.Valida("ConviteCriado", corpo);
        Assert.Equal(email.ToLowerInvariant(), corpo.GetProperty("email").GetString());
        Assert.Equal("Metalúrgica Vale Claro Ltda.", corpo.GetProperty("empresaNome").GetString());
        var token = corpo.GetProperty("token").GetString()!;
        Assert.True(token.Length >= 43, "o token tem pelo menos 256 bits");

        // O banco guarda só o hash; a lista da organização não mostra o token.
        var convite = await ConviteNoBancoAsync(email.ToLowerInvariant());
        Assert.NotNull(convite.TokenHash);
        Assert.NotEqual(token, convite.TokenHash);
        var organizacao = await marina.Http.GetStringAsync("/api/organizacao");
        Assert.DoesNotContain(token, organizacao);
        Assert.Contains(("convite.enviado", $"Marina convidou {email.ToLowerInvariant()} como RepresentanteEmpresa"),
            await EventosAsync(e => e.Tipo == "convite.enviado"));
    }

    [Theory]
    [InlineData("rafael@instituto.exemplo")] // já é membro
    [InlineData("  CARLOS@empresa.exemplo ")] // membro de empresa, com outra caixa e espaços
    public async Task Convite_para_quem_ja_tem_conta_responde_409(string email)
    {
        using var marina = await ComoAsync("marina");

        var resposta = await PostarAsync(marina, "/api/organizacao/convites", new { email, papel = "Pesquisador" });

        Esperado(HttpStatusCode.Conflict, resposta);
        Assert.Equal(MensagemRepetido, await ClienteRotta.MensagemAsync(resposta));
    }

    [Fact]
    public async Task Convite_repetido_responde_409_e_nao_grava_outro()
    {
        using var marina = await ComoAsync("marina");
        var email = $"{Unico("repetido")}@instituto.exemplo";
        await ConvidarAsync(marina, email);

        var resposta = await PostarAsync(marina, "/api/organizacao/convites", new { email = email.ToUpperInvariant(), papel = "GestorPMO" });

        Esperado(HttpStatusCode.Conflict, resposta);
        Assert.Equal(MensagemRepetido, await ClienteRotta.MensagemAsync(resposta));
        Assert.Equal(1, await ContarAsync(db => db.Convites.IgnoreQueryFilters().Where(c => c.Email == email)));
    }

    [Fact]
    public async Task Convite_vencido_nao_impede_convidar_de_novo()
    {
        using var marina = await ComoAsync("marina");
        var email = $"{Unico("de-novo")}@instituto.exemplo";
        var (id, _) = await ConvidarAsync(marina, email);
        await VencerAsync(id);

        await ConvidarAsync(marina, email);
    }

    public static TheoryData<string, object> ConvitesInvalidos => new()
    {
        { "Informe um e-mail válido, como nome@empresa.com.br.", new { email = "sem-arroba", papel = "Pesquisador" } },
        { "Informe um e-mail válido, como nome@empresa.com.br.", new { email = "", papel = "Pesquisador" } },
        { "Escolha o papel: Gestor do PMO, Pesquisador ou Representante da empresa.", new { email = "x@instituto.exemplo", papel = "Admin" } },
        { "Escolha o papel: Gestor do PMO, Pesquisador ou Representante da empresa.", new { email = "x@instituto.exemplo" } },
        { "Escolha a empresa que a pessoa representa.", new { email = "x@empresa.exemplo", papel = "RepresentanteEmpresa" } },
        { "Escolha a empresa que a pessoa representa.", new { email = "x@empresa.exemplo", papel = "RepresentanteEmpresa", empresaId = "ict-exemplo" } },
    };

    [Theory]
    [MemberData(nameof(ConvitesInvalidos))]
    public async Task Convite_com_dado_invalido_responde_422(string mensagem, object corpo)
    {
        using var marina = await ComoAsync("marina");

        var resposta = await PostarAsync(marina, "/api/organizacao/convites", corpo);

        Esperado(HttpStatusCode.UnprocessableEntity, resposta);
        Assert.Equal(mensagem, await ClienteRotta.MensagemAsync(resposta));
    }

    [Theory]
    [InlineData("rafael")]
    [InlineData("carlos")]
    public async Task Outros_papeis_nao_convidam(string pessoa)
    {
        using var cliente = await ComoAsync(pessoa);
        var email = $"{Unico("barrado")}@instituto.exemplo";

        var resposta = await PostarAsync(cliente, "/api/organizacao/convites", new { email, papel = "Pesquisador" });

        Esperado(HttpStatusCode.Forbidden, resposta);
        Assert.Equal(0, await ContarAsync(db => db.Convites.IgnoreQueryFilters().Where(c => c.Email == email)));
    }

    // ── Link e aceite ────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task Convidado_aceita_cria_a_conta_e_entra_com_o_papel_do_convite()
    {
        using var marina = await ComoAsync("marina");
        var email = $"{Unico("aceita")}@instituto.exemplo";
        var (_, token) = await ConvidarAsync(marina, email);

        var resposta = await AceitarAsync(token, nome: "  Beatriz Fontes ", cargo: " Pesquisadora ");

        Esperado(HttpStatusCode.Created, resposta);
        var corpo = await ClienteRotta.JsonAsync(resposta);
        Contrato.Valida("ContaCriada", corpo);
        Assert.Equal(email, corpo.GetProperty("email").GetString());
        Assert.Null(Cookies.Linha(resposta, "rotta.sessao")); // o aceite não abre sessão

        using var nova = fabrica.NovoCliente();
        Esperado(HttpStatusCode.OK, await nova.EntrarAsync(email, "senha-forte-123"));
        var sessao = await ClienteRotta.JsonAsync(await nova.SessaoAsync());
        var usuario = sessao.GetProperty("usuario");
        Assert.Equal("Beatriz Fontes", usuario.GetProperty("nome").GetString());
        Assert.Equal("Pesquisadora", usuario.GetProperty("cargo").GetString());
        Assert.Equal("Pesquisador", usuario.GetProperty("papel").GetString());
        Assert.Equal("Instituto de Tecnologia Exemplo", usuario.GetProperty("organizacao").GetString());
        // Pesquisadora nova não participa de projeto nenhum ainda.
        Assert.Equal(0, (await ClienteRotta.JsonAsync(await nova.Http.GetAsync("/api/projetos"))).GetArrayLength());
    }

    [Fact]
    public async Task Representante_convidado_entra_na_empresa_e_ve_os_projetos_dela()
    {
        using var marina = await ComoAsync("marina");
        var email = $"{Unico("rep-mare")}@empresa.exemplo";
        var (_, token) = await ConvidarAsync(marina, email, "RepresentanteEmpresa", "emp-mare");

        Esperado(HttpStatusCode.Created, await AceitarAsync(token, cargo: "Inspetor de dutos"));

        using var nova = fabrica.NovoCliente();
        Esperado(HttpStatusCode.OK, await nova.EntrarAsync(email, "senha-forte-123"));
        Esperado(HttpStatusCode.OK, await nova.Http.GetAsync("/api/projetos/corrosao")); // projeto da Maré Alta
        Esperado(HttpStatusCode.NotFound, await nova.Http.GetAsync("/api/projetos/baterias"));
    }

    [Fact]
    public async Task Convite_so_pode_ser_usado_uma_vez()
    {
        using var marina = await ComoAsync("marina");
        var email = $"{Unico("uma-vez")}@instituto.exemplo";
        var (_, token) = await ConvidarAsync(marina, email);
        Esperado(HttpStatusCode.Created, await AceitarAsync(token));

        var segunda = await AceitarAsync(token, nome: "Outra Pessoa", senha: "outra-senha-456");

        Esperado(HttpStatusCode.Conflict, segunda);
        Assert.Equal("Este convite já foi usado. Entre com o seu e-mail e senha.", await ClienteRotta.MensagemAsync(segunda));
        Assert.Equal(1, await ContarAsync(db => db.Usuarios.Where(u => u.Email == email)));
        using var nova = fabrica.NovoCliente();
        Esperado(HttpStatusCode.Unauthorized, await nova.EntrarAsync(email, "outra-senha-456")); // a senha não mudou
    }

    [Fact]
    public async Task Convite_vencido_nao_cria_conta()
    {
        using var marina = await ComoAsync("marina");
        var email = $"{Unico("vence")}@instituto.exemplo";
        var (id, token) = await ConvidarAsync(marina, email);
        await VencerAsync(id);

        var resposta = await AceitarAsync(token);

        Esperado(HttpStatusCode.Conflict, resposta);
        Assert.Equal("Este convite expirou. Peça um convite novo à gestão do projeto.", await ClienteRotta.MensagemAsync(resposta));
        Assert.Equal(0, await ContarAsync(db => db.Usuarios.Where(u => u.Email == email)));
    }

    [Theory]
    [InlineData("token-que-nao-existe")]
    [InlineData("")]
    [InlineData(null)]
    public async Task Token_desconhecido_responde_404(string? token)
    {
        var resposta = await AceitarAsync(token);

        Esperado(HttpStatusCode.NotFound, resposta);
        Assert.Equal("Este link de convite não vale mais. Peça um link novo à gestão do projeto.", await ClienteRotta.MensagemAsync(resposta));
    }

    public static TheoryData<string, string, string, string> AceitesInvalidos => new()
    {
        { "Informe o seu nome completo.", " ab ", "Pesquisadora", "senha-forte-123" },
        { "Informe o seu cargo.", "Pessoa Convidada", " ", "senha-forte-123" },
        { "Use uma senha com pelo menos 8 caracteres.", "Pessoa Convidada", "Pesquisadora", "curta" },
        { "Use uma senha com até 128 caracteres.", "Pessoa Convidada", "Pesquisadora", new string('a', 129) },
    };

    [Theory]
    [MemberData(nameof(AceitesInvalidos))]
    public async Task Aceite_com_dado_invalido_responde_422_e_o_convite_continua_valendo(string mensagem, string nome, string cargo, string senha)
    {
        using var marina = await ComoAsync("marina");
        var email = $"{Unico("invalido")}@instituto.exemplo";
        var (_, token) = await ConvidarAsync(marina, email);

        var resposta = await AceitarAsync(token, nome, cargo, senha);

        Esperado(HttpStatusCode.UnprocessableEntity, resposta);
        Assert.Equal(mensagem, await ClienteRotta.MensagemAsync(resposta));
        Assert.Null((await ConviteNoBancoAsync(email)).AceitoEm);
        Esperado(HttpStatusCode.Created, await AceitarAsync(token)); // corrigido, o mesmo link funciona
    }

    [Fact]
    public async Task Aceite_sem_antiforgery_responde_400_e_nao_cria_conta()
    {
        using var marina = await ComoAsync("marina");
        var email = $"{Unico("csrf")}@instituto.exemplo";
        var (_, token) = await ConvidarAsync(marina, email);

        var resposta = await AceitarAsync(token, comToken: false);

        Esperado(HttpStatusCode.BadRequest, resposta);
        Assert.Equal(0, await ContarAsync(db => db.Usuarios.Where(u => u.Email == email)));
        Assert.Null((await ConviteNoBancoAsync(email)).AceitoEm);
    }

    [Fact]
    public async Task Link_novo_invalida_o_anterior()
    {
        using var marina = await ComoAsync("marina");
        var email = $"{Unico("link")}@instituto.exemplo";
        var (id, antigo) = await ConvidarAsync(marina, email);

        var resposta = await PostarAsync(marina, $"/api/organizacao/convites/{id}/link", null);

        Esperado(HttpStatusCode.OK, resposta);
        var link = await ClienteRotta.JsonAsync(resposta);
        Contrato.Valida("LinkConvite", link);
        var novo = link.GetProperty("token").GetString()!;
        Assert.NotEqual(antigo, novo);
        Esperado(HttpStatusCode.NotFound, await AceitarAsync(antigo));
        Esperado(HttpStatusCode.Created, await AceitarAsync(novo));
    }

    [Fact]
    public async Task Link_de_convite_usado_ou_de_outro_instituto_responde_404()
    {
        using var marina = await ComoAsync("marina");
        var (usado, token) = await ConvidarAsync(marina, $"{Unico("link-usado")}@instituto.exemplo");
        Esperado(HttpStatusCode.Created, await AceitarAsync(token));
        var (pendente, _) = await ConvidarAsync(marina, $"{Unico("link-outro")}@instituto.exemplo");
        using var gestor = await ComoAsync("gestor-tres");

        Esperado(HttpStatusCode.NotFound, await PostarAsync(marina, $"/api/organizacao/convites/{usado}/link", null));
        Esperado(HttpStatusCode.NotFound, await PostarAsync(gestor, $"/api/organizacao/convites/{pendente}/link", null));
        Esperado(HttpStatusCode.NotFound, await PostarAsync(marina, "/api/organizacao/convites/nao-existe/link", null));
    }

    [Fact]
    public async Task Outros_papeis_nao_geram_link()
    {
        using var marina = await ComoAsync("marina");
        var (id, _) = await ConvidarAsync(marina, $"{Unico("link-barrado")}@instituto.exemplo");
        using var rafael = await ComoAsync("rafael");

        Esperado(HttpStatusCode.Forbidden, await PostarAsync(rafael, $"/api/organizacao/convites/{id}/link", null));
    }

    private async Task VencerAsync(string conviteId)
    {
        await using var db = fabrica.Contexto(new Como(null, null, null));
        await db.Database.ExecuteSqlInterpolatedAsync(
            $"UPDATE convites SET enviado_em = now() - interval '8 days', expira_em = now() - interval '1 day' WHERE id = {conviteId}");
    }

    // ── Sessão e antiforgery ─────────────────────────────────────────────────────────────

    public static TheoryData<string> RotasQueAlteram => new()
    {
        "/api/projetos",
        "/api/projetos/soldas/entregas",
        "/api/organizacao/convites",
        "/api/organizacao/convites/qualquer/link",
    };

    [Theory]
    [MemberData(nameof(RotasQueAlteram))]
    public async Task Sem_sessao_responde_401(string rota)
    {
        using var anonimo = await AnonimoAsync();
        Esperado(HttpStatusCode.Unauthorized, await PostarAsync(anonimo, rota, new { }));
    }

    [Fact]
    public async Task Organizacao_sem_sessao_responde_401()
    {
        using var anonimo = fabrica.NovoCliente();
        Esperado(HttpStatusCode.Unauthorized, await anonimo.Http.GetAsync("/api/organizacao"));
    }

    [Theory]
    [MemberData(nameof(RotasQueAlteram))]
    public async Task Sem_antiforgery_responde_400_e_nao_grava(string rota)
    {
        using var marina = await ComoAsync("marina");
        var projetos = await ContarAsync(db => db.Projetos.IgnoreQueryFilters());
        var entregas = await ContarAsync(db => db.Entregas.IgnoreQueryFilters());
        var convites = await ContarAsync(db => db.Convites.IgnoreQueryFilters());
        object corpo = rota switch
        {
            "/api/projetos" => ProjetoValido(),
            "/api/projetos/soldas/entregas" => EntregaValida(),
            _ => new { email = $"{Unico("csrf")}@instituto.exemplo", papel = "Pesquisador" },
        };

        Esperado(HttpStatusCode.BadRequest, await PostarAsync(marina, rota, corpo, comToken: false));

        Assert.Equal(projetos, await ContarAsync(db => db.Projetos.IgnoreQueryFilters()));
        Assert.Equal(entregas, await ContarAsync(db => db.Entregas.IgnoreQueryFilters()));
        Assert.Equal(convites, await ContarAsync(db => db.Convites.IgnoreQueryFilters()));
    }
}
