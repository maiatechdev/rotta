using System.Net;
using System.Text.Json;
using Rotta.Api.Tests.Infra;

namespace Rotta.Api.Tests;

public class FundacaoTests(FabricaSemBanco fabrica) : IClassFixture<FabricaSemBanco>
{
    private readonly HttpClient _cliente = fabrica.CreateClient();

    [Fact]
    public async Task Saude_responde_ok()
    {
        var resposta = await _cliente.GetAsync("/saude");

        Assert.Equal(HttpStatusCode.OK, resposta.StatusCode);
    }

    [Fact]
    public async Task Sem_sessao_qualquer_rota_da_api_responde_401_em_ProblemDetails()
    {
        // Seguro por padrão: sem sessão, a API não revela nem quais rotas existem.
        var resposta = await _cliente.GetAsync("/api/nao-existe");

        Assert.Equal(HttpStatusCode.Unauthorized, resposta.StatusCode);
        Assert.Equal("application/problem+json", resposta.Content.Headers.ContentType?.MediaType);

        using var corpo = JsonDocument.Parse(await resposta.Content.ReadAsStringAsync());
        Assert.Equal(401, corpo.RootElement.GetProperty("status").GetInt32());
        Assert.Equal("Entre para continuar.", corpo.RootElement.GetProperty("mensagem").GetString());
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
