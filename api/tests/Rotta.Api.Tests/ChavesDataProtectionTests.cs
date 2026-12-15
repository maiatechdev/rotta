using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Rotta.Api.Tests.Infra;
using static Rotta.Api.Tests.Infra.Estado;

namespace Rotta.Api.Tests;

/// <summary>
/// Sessões sobrevivem ao reinício da API (#90). Na Render, o contêiner some quando a API dorme ou
/// é publicada de novo; as chaves que cifram o cookie de sessão e o token antiforgery ficam no banco.
/// O teste sobe uma segunda instância da API, ligada ao mesmo banco, e usa nela os cookies da primeira.
/// </summary>
public class ChavesDataProtectionTests(FabricaComBanco fabrica) : IClassFixture<FabricaComBanco>
{
    /// <summary>Outra instância da API no mesmo banco, sem rodar o seed de novo.</summary>
    private sealed class OutraInstancia(string conexao, string pasta) : WebApplicationFactory<Program>
    {
        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseEnvironment("Development");
            builder.UseSetting("ConnectionStrings:Rotta", conexao);
            builder.UseSetting("Banco:SeedDemonstracao", "false");
            builder.UseSetting("Armazenamento:Pasta", pasta);
        }
    }

    [Fact]
    public async Task As_chaves_ficam_no_banco()
    {
        using var cliente = fabrica.NovoCliente();
        Esperado(HttpStatusCode.OK, await cliente.EntrarAsync("marina@instituto.exemplo", FabricaComBanco.SenhaDemo));

        await using var db = fabrica.Contexto(new Como(null, null, null));
        Assert.True(await db.DataProtectionKeys.CountAsync() > 0);
    }

    [Fact]
    public async Task Sessao_e_token_de_uma_instancia_valem_na_instancia_nova()
    {
        // Primeira instância, com os cookies controlados à mão, como o navegador faria.
        using var primeira = fabrica.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost"), HandleCookies = false });
        var inicio = await primeira.GetAsync("/api/antiforgery");
        var antiforgery = Cookies.Valor(inicio, "rotta.antiforgery");
        var login = new HttpRequestMessage(HttpMethod.Post, "/api/sessao")
        {
            Content = JsonContent.Create(new { email = "marina@instituto.exemplo", senha = FabricaComBanco.SenhaDemo }),
        };
        login.Headers.Add("Cookie", $"rotta.antiforgery={antiforgery}");
        login.Headers.Add("X-XSRF-TOKEN", Cookies.Valor(inicio, "XSRF-TOKEN"));
        var resposta = await primeira.SendAsync(login);
        Esperado(HttpStatusCode.OK, resposta);
        var sessao = Cookies.Valor(resposta, "rotta.sessao");

        // O token muda com a sessão: o front busca um novo depois de entrar.
        var depois = new HttpRequestMessage(HttpMethod.Get, "/api/antiforgery");
        depois.Headers.Add("Cookie", $"rotta.sessao={sessao}; rotta.antiforgery={antiforgery}");
        var token = await primeira.SendAsync(depois);
        antiforgery = Cookies.Valor(token, "rotta.antiforgery") ?? antiforgery;
        var xsrf = Cookies.Valor(token, "XSRF-TOKEN");
        Assert.NotNull(sessao);
        Assert.NotNull(antiforgery);
        Assert.NotNull(xsrf);

        await using var nova = new OutraInstancia(fabrica.ConnectionString, fabrica.PastaArmazenamento);
        using var http = nova.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost"), HandleCookies = false });
        var cookies = $"rotta.sessao={sessao}; rotta.antiforgery={antiforgery}; XSRF-TOKEN={xsrf}";

        // A sessão continua: a instância nova decifra o cookie com a chave guardada no banco.
        var quemSou = new HttpRequestMessage(HttpMethod.Get, "/api/sessao");
        quemSou.Headers.Add("Cookie", cookies);
        Esperado(HttpStatusCode.OK, await http.SendAsync(quemSou));

        // O token antiforgery também: sair (DELETE) não volta 400.
        var sair = new HttpRequestMessage(HttpMethod.Delete, "/api/sessao");
        sair.Headers.Add("Cookie", cookies);
        sair.Headers.Add("X-XSRF-TOKEN", xsrf);
        var saida = await http.SendAsync(sair);
        Assert.True(saida.IsSuccessStatusCode, $"Esperava sucesso, veio {(int)saida.StatusCode}: {await saida.Content.ReadAsStringAsync()}");
    }
}
