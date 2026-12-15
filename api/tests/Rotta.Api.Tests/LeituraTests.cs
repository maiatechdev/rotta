using System.Net;
using System.Text.Json;
using Rotta.Api.Tests.Infra;
using static Rotta.Api.Tests.Infra.Estado;

namespace Rotta.Api.Tests;

/// <summary>
/// Leituras do fluxo da demo (#56): papel certo, papel errado, sem sessão, isolamento por HTTP
/// e a forma de cada resposta conferida contra o openapi.yaml.
/// O "hoje" do servidor é 01/12/2026, o mesmo do protótipo.
/// </summary>
public class LeituraTests(FabricaComBanco fabrica) : IClassFixture<FabricaComBanco>
{
    private const string Senha = FabricaComBanco.SenhaDemo;

    private async Task<ClienteRotta> ComoAsync(string pessoa)
    {
        var cliente = fabrica.NovoCliente();
        var email = pessoa is "carlos" or "helena" or "otavio" ? $"{pessoa}@empresa.exemplo" : $"{pessoa}@instituto.exemplo";
        Esperado(HttpStatusCode.OK, await cliente.EntrarAsync(email, Senha));
        return cliente;
    }

    private static async Task<JsonElement> Ok(HttpResponseMessage resposta)
    {
        Esperado(HttpStatusCode.OK, resposta);
        return await ClienteRotta.JsonAsync(resposta);
    }

    private static string[] Ids(JsonElement lista, string campo = "id") =>
        lista.EnumerateArray().Select(x => x.GetProperty(campo).GetString()!).ToArray();

    // ── Sem sessão ───────────────────────────────────────────────────────────────────────

    [Theory]
    [InlineData("/api/visao-geral")]
    [InlineData("/api/projetos")]
    [InlineData("/api/projetos/baterias")]
    [InlineData("/api/projetos/baterias/relatorio")]
    [InlineData("/api/entregas/bat-e1")]
    [InlineData("/api/minhas-entregas")]
    [InlineData("/api/pessoas")]
    public async Task Sem_sessao_responde_401(string rota)
    {
        using var cliente = fabrica.NovoCliente();

        var resposta = await cliente.Http.GetAsync(rota);

        Esperado(HttpStatusCode.Unauthorized, resposta);
        Assert.Equal("Entre para continuar.", await ClienteRotta.MensagemAsync(resposta));
    }

    // ── Visão geral ──────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task Visao_geral_da_gestora_mostra_o_passo_1_da_demo()
    {
        using var marina = await ComoAsync("marina");

        var visao = await Ok(await marina.Http.GetAsync("/api/visao-geral"));

        Contrato.Valida("VisaoGeral", visao);
        Assert.Equal(3, visao.GetProperty("projetosAtivos").GetInt32()); // baterias, corrosão, compósito
        Assert.Equal(1, visao.GetProperty("atrasadas").GetInt32());
        Assert.Equal(1, visao.GetProperty("aguardandoAprovacao").GetInt32());
        Assert.Equal(["bat-e4"], visao.GetProperty("atrasos").EnumerateArray().Select(a => a.GetProperty("entrega").GetProperty("id").GetString()));

        var prestacao = visao.GetProperty("proximaPrestacao");
        Assert.Equal("baterias", prestacao.GetProperty("projetoId").GetString());
        Assert.Equal("EMBRAPII", prestacao.GetProperty("financiador").GetString());
        Assert.Equal("2027-01-31", prestacao.GetProperty("data").GetString());
        Assert.Equal(1, prestacao.GetProperty("entregasAprovadas").GetInt32());
        Assert.Equal(4, prestacao.GetProperty("totalEntregas").GetInt32());

        Assert.True(visao.GetProperty("proximosPrazos").GetArrayLength() <= 5);
        var atividade = visao.GetProperty("atividade");
        Assert.Equal("h1", atividade[0].GetProperty("id").GetString());
        Assert.Equal("2026-11-30", atividade[0].GetProperty("em").GetString());
    }

    [Theory]
    [InlineData("rafael")]
    [InlineData("carlos")]
    public async Task Visao_geral_para_outros_papeis_responde_403(string pessoa)
    {
        using var cliente = await ComoAsync(pessoa);

        var resposta = await cliente.Http.GetAsync("/api/visao-geral");

        Esperado(HttpStatusCode.Forbidden, resposta);
        Assert.Equal("Seu papel não permite esta ação.", await ClienteRotta.MensagemAsync(resposta));
    }

    // ── Projetos ─────────────────────────────────────────────────────────────────────────

    [Theory]
    [InlineData("marina", new[] { "baterias", "composito", "corrosao", "soldas" })]
    [InlineData("rafael", new[] { "baterias", "soldas" })]
    [InlineData("carlos", new[] { "baterias", "composito" })]
    [InlineData("helena", new[] { "corrosao" })]
    public async Task Lista_de_projetos_respeita_a_visibilidade_e_o_contrato(string pessoa, string[] esperados)
    {
        using var cliente = await ComoAsync(pessoa);

        var lista = await Ok(await cliente.Http.GetAsync("/api/projetos"));

        Contrato.ValidaLista("ProjetoResumo", lista);
        Assert.Equal(esperados, Ids(lista));
    }

    [Theory]
    [InlineData("?financiador=EMBRAPII", new[] { "baterias", "composito" })]
    [InlineData("?financiador=Gen%C3%A9rico", new[] { "soldas" })]
    [InlineData("?status=Planejado", new[] { "soldas" })]
    [InlineData("?status=Em%20execu%C3%A7%C3%A3o&financiador=ANP", new[] { "corrosao" })]
    public async Task Filtros_de_financiador_e_status(string consulta, string[] esperados)
    {
        using var marina = await ComoAsync("marina");

        var lista = await Ok(await marina.Http.GetAsync("/api/projetos" + consulta));

        Assert.Equal(esperados, Ids(lista));
    }

    [Theory]
    [InlineData("?financiador=FINEP")]
    [InlineData("?status=Cancelado")]
    public async Task Filtro_fora_da_lista_responde_422(string consulta)
    {
        using var marina = await ComoAsync("marina");

        Esperado(HttpStatusCode.UnprocessableEntity, await marina.Http.GetAsync("/api/projetos" + consulta));
    }

    [Fact]
    public async Task Resumo_calcula_atraso_marcos_e_proximo_prazo_no_servidor()
    {
        using var marina = await ComoAsync("marina");

        var lista = await Ok(await marina.Http.GetAsync("/api/projetos"));
        var baterias = lista.EnumerateArray().Single(p => p.GetProperty("id").GetString() == "baterias");
        var composito = lista.EnumerateArray().Single(p => p.GetProperty("id").GetString() == "composito");

        Assert.Equal("Montadora Horizonte S.A.", baterias.GetProperty("empresaNome").GetString());
        Assert.Equal(8, baterias.GetProperty("totalEntregas").GetInt32());
        Assert.Equal(1, baterias.GetProperty("entregasAprovadas").GetInt32());
        Assert.Equal(1, baterias.GetProperty("entregasAtrasadas").GetInt32());
        Assert.Equal(1, baterias.GetProperty("aguardandoAprovacao").GetInt32());
        Assert.Equal(0, baterias.GetProperty("marcosConcluidos").GetInt32());
        Assert.Equal("2026-12-08", baterias.GetProperty("proximoPrazo").GetString());
        Assert.Equal(["carlos", "julia", "marina", "rafael"], baterias.GetProperty("participantesIds").EnumerateArray().Select(x => x.GetString()));

        Assert.Equal(3, composito.GetProperty("marcosConcluidos").GetInt32());
    }

    [Fact]
    public async Task Projeto_tem_marcos_derivados_participantes_e_historico()
    {
        using var carlos = await ComoAsync("carlos");

        var projeto = await Ok(await carlos.Http.GetAsync("/api/projetos/baterias"));

        Contrato.Valida("ProjetoDetalhe", projeto);
        var marcos = projeto.GetProperty("marcos");
        Assert.Equal(["bat-m1", "bat-m2", "bat-m3", "bat-m4"], Ids(marcos));
        Assert.Equal(["Em execução", "Em execução", "Em execução", "Planejado"],
            marcos.EnumerateArray().Select(m => m.GetProperty("estado").GetString()));
        Assert.Equal(4, projeto.GetProperty("participantes").GetArrayLength());
        Assert.Equal(["h1", "h2", "h3", "h4"], Ids(projeto.GetProperty("historico")));
    }

    // ── Entrega ──────────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task Entrega_aprovada_traz_evidencias_comentarios_e_aprovacao()
    {
        using var rafael = await ComoAsync("rafael");

        var entrega = await Ok(await rafael.Http.GetAsync("/api/entregas/bat-e1"));

        Contrato.Valida("Entrega", entrega);
        Assert.Equal("Aprovada", entrega.GetProperty("estado").GetString());
        Assert.Equal(["ev2", "ev1"], Ids(entrega.GetProperty("evidencias"))); // da mais antiga para a mais nova
        Assert.Equal(1840, entrega.GetProperty("evidencias")[1].GetProperty("tamanhoKb").GetInt32());
        Assert.Equal("2026-11-17", entrega.GetProperty("evidencias")[1].GetProperty("enviadaEm").GetString());
        Assert.Equal("carlos", entrega.GetProperty("aprovacao").GetProperty("porId").GetString());
        Assert.Equal("2026-11-19", entrega.GetProperty("aprovacao").GetProperty("em").GetString());
        Assert.False(entrega.TryGetProperty("devolucao", out _));
    }

    [Fact]
    public async Task Entrega_devolvida_traz_o_motivo_e_a_aguardando_nao_traz_decisao()
    {
        using var rafael = await ComoAsync("rafael");

        var devolvida = await Ok(await rafael.Http.GetAsync("/api/entregas/bat-e3"));
        var aguardando = await Ok(await rafael.Http.GetAsync("/api/entregas/bat-e2"));

        Contrato.Valida("Entrega", devolvida);
        Contrato.Valida("Entrega", aguardando);
        Assert.StartsWith("Faltou o diagrama de aterramento", devolvida.GetProperty("devolucao").GetProperty("motivo").GetString());
        Assert.False(aguardando.TryGetProperty("aprovacao", out _));
        Assert.False(aguardando.TryGetProperty("devolucao", out _));
    }

    // ── Relatório do período (#62) ───────────────────────────────────────────────────────

    [Fact]
    public async Task Relatorio_traz_so_o_que_entra_no_periodo()
    {
        using var marina = await ComoAsync("marina");

        var relatorio = await Ok(await marina.Http.GetAsync("/api/projetos/baterias/relatorio"));

        Contrato.Valida("Relatorio", relatorio);
        // Prestação em 31/01/2027; seis meses antes seria 31/07/2026, mas o projeto começa em 03/08/2026.
        Assert.Equal("2026-08-03", relatorio.GetProperty("periodo").GetProperty("inicio").GetString());
        Assert.Equal("2027-01-31", relatorio.GetProperty("periodo").GetProperty("fim").GetString());
        Assert.Equal("baterias", relatorio.GetProperty("projeto").GetProperty("id").GetString());

        var marcos = relatorio.GetProperty("marcos");
        Assert.Equal(["bat-m1", "bat-m2"], Ids(marcos));
        Assert.Equal(["bat-e1", "bat-e2"], Ids(marcos[0].GetProperty("entregas")));
        Assert.Equal(["bat-e4", "bat-e3"], Ids(marcos[1].GetProperty("entregas"))); // por prazo
        Assert.Equal(["bat-e5", "bat-e6", "bat-e7", "bat-e8"], Ids(relatorio.GetProperty("proximosPeriodos")));

        var resumo = relatorio.GetProperty("resumo");
        Assert.Equal(1, resumo.GetProperty("entregasAprovadas").GetInt32());
        Assert.Equal(4, resumo.GetProperty("totalEntregas").GetInt32());
        Assert.Equal(1, resumo.GetProperty("entregasAtrasadas").GetInt32());
        Assert.Equal(0, resumo.GetProperty("marcosConcluidos").GetInt32());
        Assert.Equal(2, resumo.GetProperty("totalMarcos").GetInt32());
        Assert.Equal(3, relatorio.GetProperty("pendencias").GetProperty("naoAprovadas").GetInt32());

        var aprovada = marcos[0].GetProperty("entregas")[0];
        Assert.Equal("carlos", aprovada.GetProperty("aprovacao").GetProperty("porId").GetString());
    }

    [Fact]
    public async Task Relatorio_abre_para_a_empresa_do_projeto()
    {
        using var carlos = await ComoAsync("carlos");

        await Ok(await carlos.Http.GetAsync("/api/projetos/baterias/relatorio"));
    }

    [Theory]
    [InlineData("helena", "baterias")]  // representante de outra empresa
    [InlineData("rafael", "corrosao")]  // pesquisador fora do projeto
    [InlineData("marina", "nao-existe")]
    public async Task Relatorio_de_projeto_que_a_pessoa_nao_enxerga_responde_404(string pessoa, string projeto)
    {
        using var cliente = await ComoAsync(pessoa);

        var resposta = await cliente.Http.GetAsync($"/api/projetos/{projeto}/relatorio");

        Esperado(HttpStatusCode.NotFound, resposta);
        Assert.Equal("Você não tem acesso a este projeto ou ele não existe.", await ClienteRotta.MensagemAsync(resposta));
    }

    // ── Minhas entregas ──────────────────────────────────────────────────────────────────

    [Fact]
    public async Task Minhas_entregas_do_pesquisador_vem_por_urgencia()
    {
        using var rafael = await ComoAsync("rafael");

        var lista = await Ok(await rafael.Http.GetAsync("/api/minhas-entregas"));

        Contrato.ValidaLista("EntregaPessoal", lista);
        var ids = Ids(lista);
        Assert.Equal(["bat-e4", "bat-e3"], ids[..2]); // atrasada, depois devolvida
        Assert.DoesNotContain("bat-e1", ids);         // aprovada não entra
        var devolvida = lista.EnumerateArray().Single(e => e.GetProperty("id").GetString() == "bat-e3");
        Assert.Equal("Faltou o diagrama de aterramento. Anexe o diagrama e envie de novo.", devolvida.GetProperty("motivoDevolucao").GetString());
        var atrasada = lista.EnumerateArray().Single(e => e.GetProperty("id").GetString() == "bat-e4");
        Assert.Equal(System.Text.Json.JsonValueKind.Null, atrasada.GetProperty("motivoDevolucao").ValueKind);
        Assert.All(ids, id => Assert.True(id.StartsWith("bat-") || id.StartsWith("sol-")));
    }

    [Fact]
    public async Task Minhas_entregas_da_empresa_sao_as_que_aguardam_a_decisao_dela()
    {
        using var carlos = await ComoAsync("carlos");
        using var helena = await ComoAsync("helena");

        Assert.Equal(["bat-e2"], Ids(await Ok(await carlos.Http.GetAsync("/api/minhas-entregas"))));
        Assert.Empty(Ids(await Ok(await helena.Http.GetAsync("/api/minhas-entregas"))));
    }

    // ── Isolamento por HTTP (passo 6 da demo) ────────────────────────────────────────────

    [Theory]
    [InlineData("helena", "/api/projetos/baterias")]
    [InlineData("helena", "/api/entregas/bat-e1")]
    [InlineData("rafael", "/api/projetos/corrosao")]
    [InlineData("rafael", "/api/entregas/cor-e1")]
    [InlineData("otavio", "/api/projetos/composito")]
    public async Task Quem_nao_enxerga_recebe_404(string pessoa, string rota)
    {
        using var cliente = await ComoAsync(pessoa);

        var resposta = await cliente.Http.GetAsync(rota);

        Esperado(HttpStatusCode.NotFound, resposta);
        Assert.Contains("Você não tem acesso", await ClienteRotta.MensagemAsync(resposta));
    }

    [Fact]
    public async Task Projeto_alheio_e_projeto_inexistente_tem_a_mesma_resposta()
    {
        using var helena = await ComoAsync("helena");

        var alheio = await helena.Http.GetAsync("/api/projetos/baterias");
        var inexistente = await helena.Http.GetAsync("/api/projetos/nao-existe");

        // Tudo igual, menos o traceId, que é único por requisição.
        static async Task<string> SemTrace(HttpResponseMessage r) =>
            System.Text.RegularExpressions.Regex.Replace(await r.Content.ReadAsStringAsync(), "\"traceId\":\"[^\"]*\"", "");
        Assert.Equal(alheio.StatusCode, inexistente.StatusCode);
        Assert.Equal(await SemTrace(alheio), await SemTrace(inexistente));
    }

    // ── Pessoas (nomes na interface) ─────────────────────────────────────────────────────

    [Theory]
    [InlineData("marina", new[] { "carlos", "helena", "julia", "marina", "otavio", "rafael" })] // o instituto e quem participa
    [InlineData("rafael", new[] { "carlos", "julia", "marina", "otavio", "rafael" })]           // baterias e soldas
    [InlineData("carlos", new[] { "carlos", "julia", "marina", "rafael" })]                     // projetos da Horizonte
    [InlineData("helena", new[] { "helena", "julia", "marina" })]                               // só corrosão
    public async Task Pessoas_sao_so_as_que_aparecem_nos_projetos_visiveis(string pessoa, string[] esperadas)
    {
        using var cliente = await ComoAsync(pessoa);

        var lista = await Ok(await cliente.Http.GetAsync("/api/pessoas"));

        Contrato.ValidaLista("Pessoa", lista);
        Assert.Equal(esperadas, Ids(lista).Order().ToArray());
    }
}
