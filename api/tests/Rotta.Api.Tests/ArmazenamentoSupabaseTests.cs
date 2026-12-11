using System.Net;
using System.Text;
using Rotta.Infrastructure.Armazenamento;

namespace Rotta.Api.Tests;

/// <summary>O cliente do Supabase Storage, sem rede: um handler falso registra as chamadas.</summary>
public class ArmazenamentoSupabaseTests
{
    private sealed class HandlerFalso(HttpStatusCode status, string corpo = "") : HttpMessageHandler
    {
        public List<(HttpMethod Metodo, string Url, string? Upsert, string? Tipo)> Chamadas { get; } = [];

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage requisicao, CancellationToken ct)
        {
            Chamadas.Add((requisicao.Method, requisicao.RequestUri!.ToString(),
                requisicao.Headers.TryGetValues("x-upsert", out var v) ? v.Single() : null,
                requisicao.Content?.Headers.ContentType?.MediaType));
            return Task.FromResult(new HttpResponseMessage(status) { Content = new StringContent(corpo) });
        }
    }

    private static (ArmazenamentoSupabase, HandlerFalso) Criar(HttpStatusCode status, string corpo = "")
    {
        var handler = new HandlerFalso(status, corpo);
        var http = new HttpClient(handler) { BaseAddress = new Uri("https://projeto.supabase.exemplo/") };
        return (new ArmazenamentoSupabase(http, "evidencias"), handler);
    }

    [Fact]
    public async Task Grava_no_bucket_privado_sem_sobrescrever()
    {
        var (armazenamento, handler) = Criar(HttpStatusCode.OK);

        await armazenamento.GravarAsync("abc123", new MemoryStream([1, 2, 3]), "application/pdf", CancellationToken.None);

        var chamada = Assert.Single(handler.Chamadas);
        Assert.Equal(HttpMethod.Post, chamada.Metodo);
        Assert.Equal("https://projeto.supabase.exemplo/storage/v1/object/evidencias/abc123", chamada.Url);
        Assert.Equal("false", chamada.Upsert);
        Assert.Equal("application/pdf", chamada.Tipo);
    }

    [Fact]
    public async Task Gravar_nao_fecha_o_stream_de_quem_chamou()
    {
        // O envio de evidência lê o tamanho do stream depois de gravar (falhou com 500 na Render).
        var (armazenamento, _) = Criar(HttpStatusCode.OK);
        var conteudo = new MemoryStream([1, 2, 3]);

        await armazenamento.GravarAsync("abc", conteudo, "application/pdf", CancellationToken.None);

        Assert.True(conteudo.CanRead);
        Assert.Equal(3, conteudo.Length);
    }

    [Fact]
    public async Task Falha_na_gravacao_vira_excecao()
    {
        var (armazenamento, _) = Criar(HttpStatusCode.InternalServerError);

        await Assert.ThrowsAsync<HttpRequestException>(() =>
            armazenamento.GravarAsync("abc", new MemoryStream([1]), "application/pdf", CancellationToken.None));
    }

    [Fact]
    public async Task Abre_o_conteudo()
    {
        var (armazenamento, handler) = Criar(HttpStatusCode.OK, "%PDF");

        await using var conteudo = await armazenamento.AbrirAsync("abc", CancellationToken.None);

        Assert.Equal("%PDF", await new StreamReader(conteudo!, Encoding.UTF8).ReadToEndAsync());
        Assert.Equal(HttpMethod.Get, handler.Chamadas.Single().Metodo);
    }

    [Theory]
    [InlineData(HttpStatusCode.NotFound)]
    [InlineData(HttpStatusCode.BadRequest)] // o Storage responde 400 para objeto inexistente
    public async Task Objeto_que_nao_existe_volta_nulo(HttpStatusCode status)
    {
        var (armazenamento, _) = Criar(status);

        Assert.Null(await armazenamento.AbrirAsync("nao-existe", CancellationToken.None));
    }

    [Fact]
    public async Task Apagar_objeto_que_ja_nao_existe_nao_falha()
    {
        var (armazenamento, handler) = Criar(HttpStatusCode.NotFound);

        await armazenamento.ApagarAsync("abc", CancellationToken.None);

        Assert.Equal(HttpMethod.Delete, handler.Chamadas.Single().Metodo);
    }
}
