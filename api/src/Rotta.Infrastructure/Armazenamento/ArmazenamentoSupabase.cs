using System.Net;
using System.Net.Http.Headers;
using Rotta.Application.Abstracoes;

namespace Rotta.Infrastructure.Armazenamento;

/// <summary>
/// Bucket privado do Supabase Storage (ADR 2026-12-07-banco-e-arquivos), acessado só pelo
/// servidor com a chave secreta do projeto. O navegador nunca fala com o Supabase, e nenhuma
/// URL pública ou assinada é gerada: o arquivo sai pelo endpoint autorizado da API.
/// </summary>
public sealed class ArmazenamentoSupabase(HttpClient http, string bucket) : IArmazenamentoArquivos
{
    public async Task GravarAsync(string chave, Stream conteudo, string tipoConteudo, CancellationToken ct)
    {
        // O stream é de quem chamou: o StreamContent o fecharia ao ser descartado.
        using var corpo = new StreamContent(new FluxoSemFechar(conteudo));
        corpo.Headers.ContentType = MediaTypeHeaderValue.Parse(tipoConteudo);
        using var requisicao = new HttpRequestMessage(HttpMethod.Post, Rota(chave)) { Content = corpo };
        requisicao.Headers.Add("x-upsert", "false"); // a chave é nova: nunca sobrescreve
        using var resposta = await http.SendAsync(requisicao, ct);
        resposta.EnsureSuccessStatusCode();
    }

    public async Task<Stream?> AbrirAsync(string chave, CancellationToken ct)
    {
        var resposta = await http.GetAsync(Rota(chave), HttpCompletionOption.ResponseHeadersRead, ct);
        if (resposta.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.BadRequest)
        {
            resposta.Dispose();
            return null;
        }
        resposta.EnsureSuccessStatusCode();
        return await resposta.Content.ReadAsStreamAsync(ct);
    }

    public async Task ApagarAsync(string chave, CancellationToken ct)
    {
        using var resposta = await http.DeleteAsync(Rota(chave), ct);
        if (resposta.StatusCode != HttpStatusCode.NotFound) resposta.EnsureSuccessStatusCode();
    }

    private string Rota(string chave) => $"storage/v1/object/{Uri.EscapeDataString(bucket)}/{Uri.EscapeDataString(chave)}";
}
