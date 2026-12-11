using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Rotta.Api.Tests.Infra;
using static Rotta.Api.Tests.Infra.Estado;

namespace Rotta.Api.Tests;

/// <summary>
/// API atrás da Vercel e da Render (#63). A requisição chega por HTTP, com o HTTPS e o IP do
/// cliente nos cabeçalhos X-Forwarded-*. Os cookies vão à mão: o cliente de teste fala HTTP e
/// não devolveria cookies Secure, como o navegador faz pela conexão HTTPS com a Vercel.
/// </summary>
public class ProxyTests(FabricaAtrasDeProxy fabrica) : IClassFixture<FabricaAtrasDeProxy>
{
    private const string Vercel = "10.20.30.40";

    private sealed class ViaProxy(HttpClient http, string encaminhadoPara) : IDisposable
    {
        private readonly Dictionary<string, string> _cookies = [];
        private string? _token;

        public async Task<HttpResponseMessage> EnviarAsync(HttpMethod metodo, string rota, object? corpo = null, bool https = true)
        {
            var requisicao = new HttpRequestMessage(metodo, rota);
            if (corpo is not null) requisicao.Content = JsonContent.Create(corpo);
            requisicao.Headers.Add("X-Forwarded-For", encaminhadoPara);
            if (https) requisicao.Headers.Add("X-Forwarded-Proto", "https");
            if (_cookies.Count > 0) requisicao.Headers.Add("Cookie", string.Join("; ", _cookies.Select(c => $"{c.Key}={c.Value}")));
            if (metodo != HttpMethod.Get && _token is not null) requisicao.Headers.Add("X-XSRF-TOKEN", _token);

            var resposta = await http.SendAsync(requisicao);
            if (resposta.Headers.TryGetValues("Set-Cookie", out var linhas))
                foreach (var par in linhas.Select(l => l.Split(';')[0]))
                    _cookies[par[..par.IndexOf('=')]] = par[(par.IndexOf('=') + 1)..];
            return resposta;
        }

        public async Task<HttpResponseMessage> EntrarAsync(string email, string senha)
        {
            Esperado(HttpStatusCode.NoContent, await EnviarAsync(HttpMethod.Get, "/api/antiforgery"));
            _token = _cookies["XSRF-TOKEN"];
            return await EnviarAsync(HttpMethod.Post, "/api/sessao", new { email, senha });
        }

        public void Dispose() => http.Dispose();
    }

    /// <summary>Cliente HTTP (sem TLS), num host que não é localhost, para o HSTS valer.</summary>
    private ViaProxy Cliente(string encaminhadoPara) =>
        new(fabrica.CreateClient(new WebApplicationFactoryClientOptions
        {
            BaseAddress = new Uri("http://rotta-api.exemplo"),
            HandleCookies = false,
            AllowAutoRedirect = false,
        }), encaminhadoPara);

    [Fact]
    public async Task Pelo_proxy_o_login_sai_com_cookie_Secure_e_HSTS()
    {
        using var cliente = Cliente($"203.0.113.10, {Vercel}");

        var resposta = await cliente.EntrarAsync("marina@instituto.exemplo", FabricaComBanco.SenhaDemo);

        Esperado(HttpStatusCode.OK, resposta);
        var sessao = Cookies.Linha(resposta, "rotta.sessao");
        Assert.NotNull(sessao);
        Assert.True(Cookies.TemAtributo(sessao, "secure"));
        Assert.True(Cookies.TemAtributo(sessao, "httponly"));
        Assert.True(Cookies.TemAtributo(sessao, "samesite=strict"));
        Assert.StartsWith("max-age=", resposta.Headers.GetValues("Strict-Transport-Security").Single());
        Esperado(HttpStatusCode.OK, await cliente.EnviarAsync(HttpMethod.Get, "/api/sessao"));
    }

    [Fact]
    public async Task Verificacao_de_saude_responde_por_HTTP_sem_redirecionar()
    {
        using var cliente = Cliente(Vercel);

        Esperado(HttpStatusCode.OK, await cliente.EnviarAsync(HttpMethod.Get, "/saude", https: false));
    }

    [Fact]
    public async Task Limite_de_login_conta_por_pessoa_e_ignora_IP_inventado()
    {
        using var ana = Cliente($"203.0.113.21, {Vercel}");
        for (var i = 0; i < FabricaComLimiteBaixo.Limite; i++)
            Esperado(HttpStatusCode.Unauthorized, await ana.EntrarAsync("marina@instituto.exemplo", $"errada-{i}"));
        Esperado(HttpStatusCode.TooManyRequests, await ana.EntrarAsync("marina@instituto.exemplo", FabricaComBanco.SenhaDemo));

        // Outra pessoa, que chega pela mesma Vercel, não é barrada pelas tentativas da primeira.
        using var bruno = Cliente($"203.0.113.22, {Vercel}");
        Esperado(HttpStatusCode.OK, await bruno.EntrarAsync("rafael@instituto.exemplo", FabricaComBanco.SenhaDemo));

        // Um IP inventado no começo do cabeçalho não tira a primeira pessoa do limite.
        using var disfarce = Cliente($"198.51.100.99, 203.0.113.21, {Vercel}");
        Esperado(HttpStatusCode.TooManyRequests, await disfarce.EntrarAsync("marina@instituto.exemplo", FabricaComBanco.SenhaDemo));
    }
}
