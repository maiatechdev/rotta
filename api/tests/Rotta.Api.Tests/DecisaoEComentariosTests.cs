using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Rotta.Api.Tests.Infra;
using Rotta.Domain.Comum;
using static Rotta.Api.Tests.Infra.Estado;

namespace Rotta.Api.Tests;

/// <summary>Decisão da empresa e comentários (#58), o passo 4 da demo.</summary>
public class DecisaoEComentariosTests(FabricaComBanco fabrica) : IClassFixture<FabricaComBanco>
{
    private const string Senha = FabricaComBanco.SenhaDemo;
    private const string MensagemMotivo = "Escreva o que precisa mudar para devolver a entrega.";
    private const string MensagemJaDecidida = "Esta entrega não está mais aguardando aprovação. Atualize a página para ver o estado atual.";

    // ── Apoio ────────────────────────────────────────────────────────────────────────────

    private async Task<ClienteRotta> ComoAsync(string pessoa)
    {
        var cliente = fabrica.NovoCliente();
        var email = pessoa is "carlos" or "helena" or "otavio" ? $"{pessoa}@empresa.exemplo" : $"{pessoa}@instituto.exemplo";
        Esperado(HttpStatusCode.OK, await cliente.EntrarAsync(email, Senha));
        return cliente;
    }

    private static Task<HttpResponseMessage> PostarAsync(ClienteRotta cliente, string rota, object corpo, bool comToken = true)
    {
        var requisicao = new HttpRequestMessage(HttpMethod.Post, rota) { Content = JsonContent.Create(corpo) };
        if (comToken) requisicao.Headers.Add("X-XSRF-TOKEN", cliente.TokenXsrf);
        return cliente.Http.SendAsync(requisicao);
    }

    private static Task<HttpResponseMessage> DecidirAsync(ClienteRotta cliente, string entregaId, string? decisao, string? comentario, bool comToken = true) =>
        PostarAsync(cliente, $"/api/entregas/{entregaId}/decisao", new { decisao, comentario }, comToken);

    private static Task<HttpResponseMessage> ComentarAsync(ClienteRotta cliente, string entregaId, string? texto, bool comToken = true) =>
        PostarAsync(cliente, $"/api/entregas/{entregaId}/comentarios", new { texto }, comToken);

    /// <summary>Põe uma entrega do seed em Aguardando aprovação, como se o pesquisador tivesse enviado.</summary>
    private async Task AguardandoAsync(string entregaId)
    {
        await using var db = fabrica.Contexto(new Como(null, null, null));
        var entrega = await db.Entregas.IgnoreQueryFilters().SingleAsync(e => e.Id == entregaId);
        entrega.DefinirEstadoDoSeed(EstadoEntrega.AguardandoAprovacao);
        await db.SaveChangesAsync();
    }

    private async Task<string> EstadoNoBancoAsync(string entregaId)
    {
        await using var db = fabrica.Contexto(new Como(null, null, null));
        var estado = await db.Entregas.IgnoreQueryFilters().Where(e => e.Id == entregaId).Select(e => e.Estado).SingleAsync();
        return Rotulos.EstadoEntrega[estado];
    }

    private async Task<List<(string Tipo, string Texto)>> EventosAsync(string entregaId)
    {
        await using var db = fabrica.Contexto(new Como(null, null, null));
        return (await db.EventosAuditoria.IgnoreQueryFilters().Where(e => e.EntregaId == entregaId)
            .Select(e => new { e.Tipo, e.Texto }).ToListAsync()).Select(e => (e.Tipo, e.Texto)).ToList();
    }

    private static JsonElement UltimoComentario(JsonElement entrega) => entrega.GetProperty("comentarios").EnumerateArray().Last();

    // ── Decisão ──────────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task Representante_aprova_com_comentario()
    {
        using var carlos = await ComoAsync("carlos");
        var eventosAntes = await EventosAsync("bat-e2"); // o seed já tem o envio da Júlia

        var resposta = await DecidirAsync(carlos, "bat-e2", "aprovar", "  Plano aprovado, pode seguir.  ");

        Esperado(HttpStatusCode.OK, resposta);
        var entrega = await ClienteRotta.JsonAsync(resposta);
        Contrato.Valida("Entrega", entrega);
        Assert.Equal("Aprovada", entrega.GetProperty("estado").GetString());
        Assert.Equal("carlos", entrega.GetProperty("aprovacao").GetProperty("porId").GetString());
        // O momento da decisão é real (só o "hoje" dos prazos é fixo na demo): conferimos o formato.
        Assert.Matches(@"^\d{4}-\d{2}-\d{2}$", entrega.GetProperty("aprovacao").GetProperty("em").GetString());
        Assert.False(entrega.TryGetProperty("devolucao", out _));
        Assert.Equal("Plano aprovado, pode seguir.", UltimoComentario(entrega).GetProperty("texto").GetString());
        Assert.Equal("carlos", UltimoComentario(entrega).GetProperty("autorId").GetString());

        // Um evento só: a decisão. O comentário que a acompanha não vira um segundo evento.
        var evento = Assert.Single((await EventosAsync("bat-e2")).Except(eventosAntes));
        Assert.Equal("entrega.aprovada", evento.Tipo);
        Assert.Contains("aprovou \"Plano de ensaios de bancada\"", evento.Texto);
    }

    [Theory]
    [InlineData("")]
    [InlineData(null)]
    public async Task Aprovar_sem_comentario_nao_cria_comentario(string? comentario)
    {
        var entregaId = comentario is null ? "bat-e4" : "bat-e5";
        await AguardandoAsync(entregaId);
        using var carlos = await ComoAsync("carlos");

        var resposta = await DecidirAsync(carlos, entregaId, "aprovar", comentario);

        Esperado(HttpStatusCode.OK, resposta);
        var entrega = await ClienteRotta.JsonAsync(resposta);
        Assert.Equal("Aprovada", entrega.GetProperty("estado").GetString());
        Assert.DoesNotContain(entrega.GetProperty("comentarios").EnumerateArray(), c => c.GetProperty("autorId").GetString() == "carlos");
    }

    [Fact]
    public async Task Representante_devolve_com_motivo()
    {
        await AguardandoAsync("bat-e6");
        using var carlos = await ComoAsync("carlos");

        var resposta = await DecidirAsync(carlos, "bat-e6", "devolver", "Falta o protocolo de calibração.");

        Esperado(HttpStatusCode.OK, resposta);
        var entrega = await ClienteRotta.JsonAsync(resposta);
        Contrato.Valida("Entrega", entrega);
        Assert.Equal("Devolvida", entrega.GetProperty("estado").GetString());
        var devolucao = entrega.GetProperty("devolucao");
        Assert.Equal("carlos", devolucao.GetProperty("porId").GetString());
        Assert.Equal("Falta o protocolo de calibração.", devolucao.GetProperty("motivo").GetString());
        Assert.False(entrega.TryGetProperty("aprovacao", out _));
        Assert.Equal("Falta o protocolo de calibração.", UltimoComentario(entrega).GetProperty("texto").GetString());
        Assert.Equal("entrega.devolvida", Assert.Single(await EventosAsync("bat-e6")).Tipo);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData(null)]
    public async Task Devolver_sem_motivo_responde_422_e_nada_muda(string? motivo)
    {
        await AguardandoAsync("bat-e7");
        using var carlos = await ComoAsync("carlos");

        var resposta = await DecidirAsync(carlos, "bat-e7", "devolver", motivo);

        Esperado(HttpStatusCode.UnprocessableEntity, resposta);
        Assert.Equal(MensagemMotivo, await ClienteRotta.MensagemAsync(resposta));
        Assert.Equal("Aguardando aprovação", await EstadoNoBancoAsync("bat-e7"));
        Assert.Empty(await EventosAsync("bat-e7"));
    }

    [Theory]
    [InlineData("talvez")]
    [InlineData("Aprovar")]
    [InlineData(null)]
    public async Task Decisao_fora_da_lista_responde_422(string? decisao)
    {
        await AguardandoAsync("bat-e7");
        using var carlos = await ComoAsync("carlos");

        var resposta = await DecidirAsync(carlos, "bat-e7", decisao, "ok");

        Esperado(HttpStatusCode.UnprocessableEntity, resposta);
        Assert.Equal("Escolha aprovar ou devolver a entrega.", await ClienteRotta.MensagemAsync(resposta));
        Assert.Equal("Aguardando aprovação", await EstadoNoBancoAsync("bat-e7"));
    }

    [Theory]
    [InlineData("aprovar", "")]
    [InlineData("devolver", "Outro motivo")]
    [InlineData("devolver", "")] // estado vem antes do motivo: o conflito é o que a pessoa precisa saber
    public async Task Decidir_entrega_que_ja_mudou_de_estado_responde_409(string decisao, string comentario)
    {
        using var carlos = await ComoAsync("carlos");

        var resposta = await DecidirAsync(carlos, "bat-e1", decisao, comentario); // já aprovada no seed

        Esperado(HttpStatusCode.Conflict, resposta);
        Assert.Equal(MensagemJaDecidida, await ClienteRotta.MensagemAsync(resposta));
        Assert.Equal("Aprovada", await EstadoNoBancoAsync("bat-e1"));
    }

    [Fact]
    public async Task Segunda_decisao_na_mesma_entrega_responde_409()
    {
        await AguardandoAsync("bat-e8");
        using var carlos = await ComoAsync("carlos");

        Esperado(HttpStatusCode.OK, await DecidirAsync(carlos, "bat-e8", "aprovar", ""));
        var segunda = await DecidirAsync(carlos, "bat-e8", "devolver", "Mudei de ideia");

        Esperado(HttpStatusCode.Conflict, segunda);
        Assert.Equal("Aprovada", await EstadoNoBancoAsync("bat-e8"));
    }

    [Fact]
    public async Task Duas_decisoes_simultaneas_so_uma_passa()
    {
        await AguardandoAsync("cmp-e7");
        var eventosAntes = (await EventosAsync("cmp-e7")).Count; // o seed já tem a aprovação antiga
        var carlos = new Como("carlos", "emp-horizonte", Papel.RepresentanteEmpresa);
        await using var primeiro = fabrica.Contexto(carlos);
        await using var segundo = fabrica.Contexto(carlos);
        var a = await primeiro.Entregas.SingleAsync(e => e.Id == "cmp-e7");
        var b = await segundo.Entregas.SingleAsync(e => e.Id == "cmp-e7");

        a.Aprovar(Ids.Novo(), "carlos", DateTimeOffset.UtcNow);
        b.Devolver(Ids.Novo(), "carlos", "Faltou o anexo.", DateTimeOffset.UtcNow);
        await primeiro.SaveChangesAsync();
        var erro = await Assert.ThrowsAsync<RegraVioladaException>(() => segundo.SaveChangesAsync());

        Assert.Contains("Atualize a página", erro.Message);
        Assert.Equal("Aprovada", await EstadoNoBancoAsync("cmp-e7"));
        Assert.Equal(eventosAntes + 1, (await EventosAsync("cmp-e7")).Count);
    }

    [Theory]
    [InlineData("rafael")]
    [InlineData("marina")]
    public async Task Quem_nao_e_representante_recebe_403(string pessoa)
    {
        await AguardandoAsync("bat-e7");
        using var cliente = await ComoAsync(pessoa);

        var resposta = await DecidirAsync(cliente, "bat-e7", "aprovar", "");

        Esperado(HttpStatusCode.Forbidden, resposta);
        Assert.Equal("Só o representante da empresa do projeto aprova ou devolve entregas.", await ClienteRotta.MensagemAsync(resposta));
        Assert.Equal("Aguardando aprovação", await EstadoNoBancoAsync("bat-e7"));
    }

    [Theory]
    [InlineData("helena", "bat-e7")] // representante de outra empresa
    [InlineData("otavio", "bat-e7")]
    [InlineData("carlos", "nao-existe")]
    public async Task Representante_de_outra_empresa_recebe_404(string pessoa, string entregaId)
    {
        await AguardandoAsync("bat-e7");
        using var cliente = await ComoAsync(pessoa);

        var resposta = await DecidirAsync(cliente, entregaId, "aprovar", "");

        Esperado(HttpStatusCode.NotFound, resposta);
        Assert.Equal("Você não tem acesso a esta entrega ou ela não existe.", await ClienteRotta.MensagemAsync(resposta));
        Assert.Equal("Aguardando aprovação", await EstadoNoBancoAsync("bat-e7"));
    }

    [Fact]
    public async Task Decisao_sem_token_antiforgery_responde_400()
    {
        await AguardandoAsync("bat-e7");
        using var carlos = await ComoAsync("carlos");

        Esperado(HttpStatusCode.BadRequest, await DecidirAsync(carlos, "bat-e7", "aprovar", "", comToken: false));
        Assert.Equal("Aguardando aprovação", await EstadoNoBancoAsync("bat-e7"));
    }

    // ── Comentários ──────────────────────────────────────────────────────────────────────

    [Theory]
    [InlineData("rafael", "bat-e3")]
    [InlineData("carlos", "bat-e3")]
    [InlineData("marina", "cor-e3")]
    public async Task Quem_enxerga_o_projeto_comenta(string pessoa, string entregaId)
    {
        using var cliente = await ComoAsync(pessoa);
        var texto = $"Comentário de {pessoa} sobre a montagem.";

        var resposta = await ComentarAsync(cliente, entregaId, $"  {texto}  ");

        Esperado(HttpStatusCode.Created, resposta);
        var entrega = await ClienteRotta.JsonAsync(resposta);
        Contrato.Valida("Entrega", entrega);
        var comentario = UltimoComentario(entrega);
        Assert.Equal(texto, comentario.GetProperty("texto").GetString());
        Assert.Equal(pessoa, comentario.GetProperty("autorId").GetString());
        Assert.Contains(await EventosAsync(entregaId), e => e.Tipo == "comentario.criado" && e.Texto.Contains("comentou em"));
    }

    [Fact]
    public async Task Comentar_nao_muda_o_estado()
    {
        using var rafael = await ComoAsync("rafael");
        var antes = await EstadoNoBancoAsync("sol-e2");

        Esperado(HttpStatusCode.Created, await ComentarAsync(rafael, "sol-e2", "Começo na segunda."));

        Assert.Equal(antes, await EstadoNoBancoAsync("sol-e2"));
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData(null)]
    public async Task Comentario_vazio_responde_422(string? texto)
    {
        using var rafael = await ComoAsync("rafael");

        var resposta = await ComentarAsync(rafael, "bat-e3", texto);

        Esperado(HttpStatusCode.UnprocessableEntity, resposta);
        Assert.Equal("Escreva o comentário antes de enviar.", await ClienteRotta.MensagemAsync(resposta));
    }

    [Fact]
    public async Task Comentario_longo_demais_responde_422()
    {
        using var rafael = await ComoAsync("rafael");

        var resposta = await ComentarAsync(rafael, "bat-e3", new string('a', 4001));

        Esperado(HttpStatusCode.UnprocessableEntity, resposta);
        Assert.Equal("Escreva um texto de até 4.000 caracteres.", await ClienteRotta.MensagemAsync(resposta));
    }

    [Theory]
    [InlineData("helena", "bat-e3")] // empresa de outro projeto
    [InlineData("julia", "sol-e1")]  // pesquisadora fora do projeto
    public async Task Quem_nao_enxerga_o_projeto_nao_comenta(string pessoa, string entregaId)
    {
        using var cliente = await ComoAsync(pessoa);

        Esperado(HttpStatusCode.NotFound, await ComentarAsync(cliente, entregaId, "Oi"));
        Assert.DoesNotContain(await EventosAsync(entregaId), e => e.Texto.Contains("Oi"));
    }

    [Fact]
    public async Task Sem_sessao_ou_sem_token_nao_comenta()
    {
        using var anonimo = fabrica.NovoCliente();
        await anonimo.BuscarTokenAsync();
        Esperado(HttpStatusCode.Unauthorized, await ComentarAsync(anonimo, "bat-e3", "Oi"));
        Esperado(HttpStatusCode.Unauthorized, await DecidirAsync(anonimo, "bat-e7", "aprovar", ""));

        using var rafael = await ComoAsync("rafael");
        Esperado(HttpStatusCode.BadRequest, await ComentarAsync(rafael, "bat-e3", "Oi", comToken: false));
    }
}
