using System.Collections.Concurrent;
using System.Net;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Npgsql;
using Rotta.Api.Tests.Infra;
using Rotta.Domain.Auditoria;
using Rotta.Domain.Comum;
using Rotta.Domain.Organizacoes;
using Rotta.Domain.Projetos;
using Rotta.Infrastructure.Dados;

namespace Rotta.Api.Tests;

/// <summary>Auditoria (#55): cada ação grava o evento na mesma transação; a tabela só aceita inserção.</summary>
public class AuditoriaTests(FabricaComBanco fabrica) : IClassFixture<FabricaComBanco>
{
    private static readonly Como Marina = new("marina", "ict-exemplo", Papel.GestorPMO);
    private static readonly Como Rafael = new("rafael", "ict-exemplo", Papel.Pesquisador);
    private static readonly Como Carlos = new("carlos", "emp-horizonte", Papel.RepresentanteEmpresa);
    private static readonly DateTimeOffset Agora = DateTimeOffset.UtcNow;

    private async Task<List<EventoAuditoria>> EventosDaEntregaAsync(string entregaId)
    {
        await using var db = fabrica.Contexto(new Como(null, null, null));
        return await db.EventosAuditoria.IgnoreQueryFilters().Where(e => e.EntregaId == entregaId).OrderBy(e => e.Em).ToListAsync();
    }

    private async Task<int> TotalDeEventosAsync()
    {
        await using var db = fabrica.Contexto(new Como(null, null, null));
        return await db.EventosAuditoria.IgnoreQueryFilters().CountAsync();
    }

    private static Evidencia NovaEvidencia(string entregaId, long tamanho = 2048) =>
        new(Ids.Novo(), entregaId, "relatorio.pdf", "application/pdf", tamanho, Ids.Novo(), "Relatório", "rafael", Agora);

    [Fact]
    public async Task Envio_de_evidencia_grava_o_evento_com_quem_o_que_e_onde()
    {
        await using (var db = fabrica.Contexto(Rafael))
        {
            var entrega = await db.Entregas.Include(e => e.Evidencias).SingleAsync(e => e.Id == "bat-e4");
            entrega.RegistrarEvidencia(NovaEvidencia(entrega.Id));
            await db.SaveChangesAsync();
        }

        var evento = Assert.Single(await EventosDaEntregaAsync("bat-e4"));
        Assert.Equal("evidencia.enviada", evento.Tipo);
        Assert.Equal("rafael", evento.AtorId);
        Assert.Equal("baterias", evento.ProjetoId);
        Assert.Equal("ict-exemplo", evento.InstitutoId);
        Assert.Equal("Rafael enviou \"Base de dados de ciclos de carga\" para aprovação", evento.Texto);
        Assert.True((DateTimeOffset.UtcNow - evento.Em).Duration() < TimeSpan.FromMinutes(1));
    }

    [Fact]
    public async Task Aprovacao_grava_o_evento()
    {
        await using (var db = fabrica.Contexto(Carlos))
        {
            var entrega = await db.Entregas.Include(e => e.Decisoes).SingleAsync(e => e.Id == "bat-e2");
            entrega.Aprovar(Ids.Novo(), "carlos", Agora);
            await db.SaveChangesAsync();
        }

        var evento = Assert.Single(await EventosDaEntregaAsync("bat-e2"), e => e.Tipo == "entrega.aprovada");
        Assert.Equal("Carlos aprovou \"Plano de ensaios de bancada\"", evento.Texto);
    }

    [Fact]
    public async Task Devolucao_com_comentario_grava_um_evento_so_de_devolucao()
    {
        // Prepara: a entrega bat-e5 recebe evidência e fica aguardando aprovação.
        await using (var db = fabrica.Contexto(Rafael))
        {
            var entrega = await db.Entregas.Include(e => e.Evidencias).SingleAsync(e => e.Id == "bat-e5");
            entrega.RegistrarEvidencia(NovaEvidencia(entrega.Id));
            await db.SaveChangesAsync();
        }

        await using (var db = fabrica.Contexto(Carlos))
        {
            var entrega = await db.Entregas.Include(e => e.Decisoes).Include(e => e.Comentarios).SingleAsync(e => e.Id == "bat-e5");
            entrega.Devolver(Ids.Novo(), "carlos", "Inclua a validação cruzada.", Agora);
            entrega.Comentar(Ids.Novo(), "carlos", "Inclua a validação cruzada.", Agora);
            await db.SaveChangesAsync();
        }

        var tipos = (await EventosDaEntregaAsync("bat-e5")).Select(e => e.Tipo).ToList();
        Assert.Equal(["evidencia.enviada", "entrega.devolvida"], tipos);
    }

    [Fact]
    public async Task Comentario_grava_o_evento()
    {
        await using (var db = fabrica.Contexto(Carlos))
        {
            var entrega = await db.Entregas.Include(e => e.Comentarios).SingleAsync(e => e.Id == "bat-e6");
            entrega.Comentar(Ids.Novo(), "carlos", "Podemos antecipar a validação?", Agora);
            await db.SaveChangesAsync();
        }

        var evento = Assert.Single(await EventosDaEntregaAsync("bat-e6"));
        Assert.Equal("comentario.criado", evento.Tipo);
        Assert.Equal("Carlos comentou em \"Validação do modelo em bancada\"", evento.Texto);
    }

    [Fact]
    public async Task Criacao_de_projeto_e_entrega_e_convite_gravam_eventos()
    {
        await using (var db = fabrica.Contexto(Marina))
        {
            var projeto = new Projeto("proj-auditoria", "ict-exemplo", "emp-vale", "Projeto auditado", Financiador.Generico,
                StatusProjeto.Planejado, new DateOnly(2027, 1, 4), new DateOnly(2027, 12, 17), 2, 4, new DateOnly(2027, 6, 30));
            var marco = projeto.AdicionarMarco("aud-m1", "Primeiro marco", new DateOnly(2027, 3, 31));
            db.Projetos.Add(projeto);
            db.Entregas.Add(new Entrega("aud-e1", projeto.Id, marco.Id, "Primeira entrega", "", "rafael", new DateOnly(2027, 3, 15)));
            db.Convites.Add(new Convite("conv-aud", "ict-exemplo", "nova.pessoa@instituto.exemplo", Papel.Pesquisador, null, "marina", Agora));
            await db.SaveChangesAsync();
        }

        await using var leitura = fabrica.Contexto(new Como(null, null, null));
        var eventos = await leitura.EventosAuditoria.IgnoreQueryFilters()
            .Where(e => e.ProjetoId == "proj-auditoria" || e.Tipo == "convite.enviado")
            .ToDictionaryAsync(e => e.Tipo, e => e.Texto);

        Assert.Equal("Marina criou o projeto \"Projeto auditado\"", eventos["projeto.criado"]);
        Assert.Equal("Marina cadastrou \"Primeira entrega\"", eventos["entrega.criada"]);
        Assert.Equal("Marina convidou nova.pessoa@instituto.exemplo como Pesquisador", eventos["convite.enviado"]);
    }

    [Fact]
    public async Task Se_a_acao_falha_o_evento_tambem_nao_fica()
    {
        var antes = await TotalDeEventosAsync();

        await using (var db = fabrica.Contexto(Rafael))
        {
            var entrega = await db.Entregas.Include(e => e.Evidencias).SingleAsync(e => e.Id == "bat-e7");
            // 0 byte viola o CHECK de tamanho: a transação inteira é desfeita.
            entrega.RegistrarEvidencia(NovaEvidencia(entrega.Id, tamanho: 0));
            await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync());
        }

        Assert.Equal(antes, await TotalDeEventosAsync());
        Assert.Empty(await EventosDaEntregaAsync("bat-e7"));
    }

    [Theory]
    [InlineData("UPDATE eventos_auditoria SET texto = 'adulterado' WHERE id = 'h1'")]
    [InlineData("DELETE FROM eventos_auditoria WHERE id = 'h1'")]
    [InlineData("TRUNCATE eventos_auditoria")]
    public async Task Banco_recusa_alterar_ou_apagar_evento(string sql)
    {
        await using var conexao = new NpgsqlConnection(fabrica.ConnectionString);
        await conexao.OpenAsync();
        await using var comando = new NpgsqlCommand(sql, conexao);

        var erro = await Assert.ThrowsAsync<PostgresException>(() => comando.ExecuteNonQueryAsync());
        Assert.Contains("A auditoria só aceita inserção", erro.MessageText);

        await using var db = fabrica.Contexto(new Como(null, null, null));
        var h1 = await db.EventosAuditoria.IgnoreQueryFilters().SingleAsync(e => e.Id == "h1");
        Assert.Equal("Carlos devolveu \"Montagem da bancada de ensaio\"", h1.Texto);
    }

    [Fact]
    public async Task Funcao_do_gatilho_tem_search_path_fixo()
    {
        // Aviso 0011 do Supabase (#92): sem search_path fixo, a função resolveria nomes pelo caminho de quem chama.
        await using var conexao = new NpgsqlConnection(fabrica.ConnectionString);
        await conexao.OpenAsync();
        await using var comando = new NpgsqlCommand(
            "SELECT array_to_string(proconfig, ',') FROM pg_proc WHERE proname = 'auditoria_somente_insercao'", conexao);

        Assert.Equal("search_path=\"\"", await comando.ExecuteScalarAsync());
    }

    [Fact]
    public async Task EF_recusa_apagar_evento_antes_de_chegar_no_banco()
    {
        await using var db = fabrica.Contexto(Marina);
        var evento = await db.EventosAuditoria.SingleAsync(e => e.Id == "h4");

        db.EventosAuditoria.Remove(evento);

        var erro = await Assert.ThrowsAsync<InvalidOperationException>(() => db.SaveChangesAsync());
        Assert.Contains("só aceita inserção", erro.Message);
    }

    [Fact]
    public void Nao_existe_rota_para_alterar_ou_apagar_evento()
    {
        var rotas = fabrica.Services.GetRequiredService<EndpointDataSource>().Endpoints.OfType<RouteEndpoint>();

        var alteramAuditoria = rotas
            .Where(r => r.RoutePattern.RawText is { } texto
                        && (texto.Contains("auditoria", StringComparison.OrdinalIgnoreCase)
                            || texto.Contains("historico", StringComparison.OrdinalIgnoreCase)
                            || texto.Contains("eventos", StringComparison.OrdinalIgnoreCase)))
            .Where(r => r.Metadata.GetMetadata<HttpMethodMetadata>()?.HttpMethods
                .Any(m => m is "PUT" or "PATCH" or "DELETE") ?? false)
            .Select(r => r.RoutePattern.RawText)
            .ToList();

        Assert.Empty(alteramAuditoria);
    }
}

/// <summary>Logs técnicos não registram senha, cookie nem conteúdo de arquivo (#55).</summary>
public class LogsTests(LogsTests.FabricaComCaptura fabrica) : IClassFixture<LogsTests.FabricaComCaptura>
{
    public sealed class FabricaComCaptura : FabricaComBanco
    {
        public ConcurrentQueue<string> Linhas { get; } = new();

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            base.ConfigureWebHost(builder);
            builder.ConfigureLogging(log =>
            {
                log.SetMinimumLevel(LogLevel.Trace); // o mais verboso possível: se vazar, aparece aqui
                log.AddProvider(new Captura(Linhas));
            });
        }
    }

    private sealed class Captura(ConcurrentQueue<string> linhas) : ILoggerProvider
    {
        public ILogger CreateLogger(string categoria) => new Registro(categoria, linhas);
        public void Dispose() { }

        private sealed class Registro(string categoria, ConcurrentQueue<string> linhas) : ILogger
        {
            public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;
            public bool IsEnabled(LogLevel logLevel) => true;
            public void Log<TState>(LogLevel nivel, EventId id, TState estado, Exception? erro, Func<TState, Exception?, string> formatar) =>
                linhas.Enqueue($"{categoria} {formatar(estado, erro)} {erro}");
        }
    }

    [Fact]
    public async Task Login_requisicoes_e_upload_nao_deixam_senha_cookie_nem_arquivo_no_log()
    {
        const string conteudoDoArquivo = "CONTEUDO-SIGILOSO-DO-ARQUIVO-7f3a";
        using var cliente = fabrica.NovoCliente();

        var login = await cliente.EntrarAsync("rafael@instituto.exemplo", FabricaComBanco.SenhaDemo);
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
        var cookieSessao = Cookies.Valor(login, "rotta.sessao")!;
        await cliente.SessaoAsync();
        await cliente.EntrarAsync("rafael@instituto.exemplo", "senha-errada-que-nao-pode-vazar");

        // Um envio multipart qualquer: o corpo nunca vai para o log.
        var arquivo = new MultipartFormDataContent { { new StringContent(conteudoDoArquivo), "arquivo", "segredo.pdf" } };
        var envio = new HttpRequestMessage(HttpMethod.Post, "/api/entregas/bat-e4/evidencias") { Content = arquivo };
        envio.Headers.Add("X-XSRF-TOKEN", cliente.TokenXsrf);
        await cliente.Http.SendAsync(envio);
        await cliente.SairAsync();

        var log = string.Join('\n', fabrica.Linhas);
        Assert.NotEmpty(fabrica.Linhas);
        Assert.DoesNotContain(FabricaComBanco.SenhaDemo, log);
        Assert.DoesNotContain("senha-errada-que-nao-pode-vazar", log);
        Assert.DoesNotContain(cookieSessao, log);
        Assert.DoesNotContain(cliente.TokenXsrf!, log);
        Assert.DoesNotContain(conteudoDoArquivo, log);
    }
}
