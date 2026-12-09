using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Rotta.Api.Tests;

public class FundacaoTests(WebApplicationFactory<Program> fabrica) : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly HttpClient _cliente = fabrica.CreateClient();

    [Fact]
    public async Task Saude_responde_ok()
    {
        var resposta = await _cliente.GetAsync("/saude");

        Assert.Equal(HttpStatusCode.OK, resposta.StatusCode);
    }

    [Fact]
    public async Task Rota_inexistente_responde_ProblemDetails_com_mensagem_em_portugues()
    {
        var resposta = await _cliente.GetAsync("/api/nao-existe");

        Assert.Equal(HttpStatusCode.NotFound, resposta.StatusCode);
        Assert.Equal("application/problem+json", resposta.Content.Headers.ContentType?.MediaType);

        using var corpo = JsonDocument.Parse(await resposta.Content.ReadAsStringAsync());
        Assert.Equal(404, corpo.RootElement.GetProperty("status").GetInt32());
        Assert.Equal(
            "Não encontramos este item ou você não tem acesso a ele.",
            corpo.RootElement.GetProperty("mensagem").GetString());
    }

    [Theory]
    [InlineData("/saude")]
    [InlineData("/api/nao-existe")]
    public async Task Toda_resposta_sai_com_cabecalhos_de_seguranca(string rota)
    {
        var resposta = await _cliente.GetAsync(rota);

        Assert.Equal("nosniff", resposta.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Contains("frame-ancestors 'none'", resposta.Headers.GetValues("Content-Security-Policy").Single());
        Assert.Equal("no-referrer", resposta.Headers.GetValues("Referrer-Policy").Single());
    }
}
