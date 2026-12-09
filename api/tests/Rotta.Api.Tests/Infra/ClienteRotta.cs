using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace Rotta.Api.Tests.Infra;

/// <summary>
/// Cliente HTTP que se comporta como o front: busca o token antiforgery e o devolve no
/// cabeçalho X-XSRF-TOKEN; os cookies ficam no próprio HttpClient.
/// </summary>
public sealed class ClienteRotta(HttpClient http) : IDisposable
{
    public HttpClient Http => http;

    public string? TokenXsrf { get; private set; }

    /// <summary>Chama GET /api/antiforgery e guarda o valor do cookie XSRF-TOKEN.</summary>
    public async Task<HttpResponseMessage> BuscarTokenAsync()
    {
        var resposta = await http.GetAsync("/api/antiforgery");
        TokenXsrf = Cookies.Valor(resposta, "XSRF-TOKEN");
        return resposta;
    }

    public async Task<HttpResponseMessage> EntrarAsync(string email, string senha, bool comToken = true)
    {
        if (comToken) await BuscarTokenAsync();
        var requisicao = new HttpRequestMessage(HttpMethod.Post, "/api/sessao") { Content = JsonContent.Create(new { email, senha }) };
        if (comToken) requisicao.Headers.Add("X-XSRF-TOKEN", TokenXsrf);
        var resposta = await http.SendAsync(requisicao);
        if (resposta.IsSuccessStatusCode) await BuscarTokenAsync(); // o token muda com a sessão
        return resposta;
    }

    public async Task<HttpResponseMessage> SairAsync(bool comToken = true)
    {
        var requisicao = new HttpRequestMessage(HttpMethod.Delete, "/api/sessao");
        if (comToken) requisicao.Headers.Add("X-XSRF-TOKEN", TokenXsrf);
        return await http.SendAsync(requisicao);
    }

    public Task<HttpResponseMessage> SessaoAsync() => http.GetAsync("/api/sessao");

    public static async Task<JsonElement> JsonAsync(HttpResponseMessage resposta) =>
        JsonDocument.Parse(await resposta.Content.ReadAsStringAsync()).RootElement.Clone();

    public static async Task<string?> MensagemAsync(HttpResponseMessage resposta) =>
        (await JsonAsync(resposta)).GetProperty("mensagem").GetString();

    public void Dispose() => http.Dispose();
}

public static class Cookies
{
    /// <summary>A linha Set-Cookie inteira de um cookie, com os atributos.</summary>
    public static string? Linha(HttpResponseMessage resposta, string nome) =>
        resposta.Headers.TryGetValues("Set-Cookie", out var linhas)
            ? linhas.FirstOrDefault(l => l.StartsWith(nome + "=", StringComparison.Ordinal))
            : null;

    public static string? Valor(HttpResponseMessage resposta, string nome) =>
        Linha(resposta, nome)?.Split(';')[0][(nome.Length + 1)..];

    public static bool TemAtributo(string linha, string atributo) =>
        linha.Split(';').Select(p => p.Trim()).Any(p => p.Equals(atributo, StringComparison.OrdinalIgnoreCase));
}

public static class Estado
{
    public static void Esperado(HttpStatusCode esperado, HttpResponseMessage resposta) =>
        Assert.True(esperado == resposta.StatusCode,
            $"Esperava {(int)esperado}, veio {(int)resposta.StatusCode}: {resposta.Content.ReadAsStringAsync().Result}");
}
