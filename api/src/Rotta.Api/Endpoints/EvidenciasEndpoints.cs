using Microsoft.AspNetCore.Http.Metadata;
using Microsoft.Net.Http.Headers;
using Rotta.Api.Http;
using Rotta.Application.Evidencias;

namespace Rotta.Api.Endpoints;

/// <summary>Envio (multipart) e download de evidências (#57), conforme docs/api/openapi.yaml.</summary>
public static class EvidenciasEndpoints
{
    private const string MensagemTamanho = "Não foi possível enviar o arquivo. Ele precisa ter até 20 MB.";
    private const string MensagemTipo = "Não foi possível enviar o arquivo. Envie PDF, PNG, JPG, DOCX ou XLSX.";

    // O corpo multipart tem o arquivo e um pouco de cabeçalho: folga de 1 MB acima dos 20 MB.
    // Arquivo entre 20 e 21 MB recebe o 413 da regra; acima disso, o 413 vem do limite do corpo.
    private const long LimiteDoCorpo = IServicoEvidencias.TamanhoMaximo + 1024 * 1024;

    public static IEndpointRouteBuilder MapEvidencias(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/entregas/{entregaId}/evidencias", async (string entregaId, HttpRequest requisicao, IServicoEvidencias servico, CancellationToken ct) =>
        {
            if (!requisicao.HasFormContentType)
                return Problemas.Com(StatusCodes.Status422UnprocessableEntity, "Envie o arquivo e a descrição como formulário (multipart/form-data).");

            IFormCollection formulario;
            try
            {
                formulario = await requisicao.ReadFormAsync(ct);
            }
            catch (Exception e) when (e is InvalidDataException or BadHttpRequestException { StatusCode: StatusCodes.Status413PayloadTooLarge })
            {
                return Problemas.Com(StatusCodes.Status413PayloadTooLarge, MensagemTamanho);
            }

            var arquivo = formulario.Files.GetFile("arquivo");
            if (arquivo is null)
                return Problemas.Com(StatusCodes.Status422UnprocessableEntity, "Selecione um arquivo para enviar.");

            await using var conteudo = arquivo.OpenReadStream();
            var (falha, entrega) = await servico.RegistrarAsync(
                entregaId, new ArquivoParaEnvio(arquivo.FileName, arquivo.Length, conteudo), formulario["descricao"], ct);

            return falha switch
            {
                FalhaEnvio.Nenhuma => Results.Created($"/api/entregas/{entregaId}", entrega),
                FalhaEnvio.NaoEncontrada => Problemas.Com(StatusCodes.Status404NotFound, "Você não tem acesso a esta entrega ou ela não existe."),
                FalhaEnvio.ArquivoGrande => Problemas.Com(StatusCodes.Status413PayloadTooLarge, MensagemTamanho),
                FalhaEnvio.TipoNaoAceito => Problemas.Com(StatusCodes.Status415UnsupportedMediaType, MensagemTipo),
                _ => Problemas.Com(StatusCodes.Status422UnprocessableEntity, "Escreva o que este arquivo comprova, em até 280 caracteres."),
            };
        })
        .WithMetadata(new RequestSizeLimitMetadata(LimiteDoCorpo))
        .WithFormOptions(multipartBodyLengthLimit: LimiteDoCorpo, bufferBody: false);

        app.MapGet("/api/evidencias/{evidenciaId}/arquivo", async (string evidenciaId, HttpContext contexto, IServicoEvidencias servico, CancellationToken ct) =>
        {
            var arquivo = await servico.AbrirArquivoAsync(evidenciaId, ct);
            if (arquivo is null)
                return Problemas.Com(StatusCodes.Status404NotFound, "Você não tem acesso a este arquivo ou ele não existe.");

            // inline: o navegador abre (PDF, imagem) em vez de forçar download. O nome vai em
            // filename* (UTF-8), para os acentos chegarem certos. nosniff vem do middleware global.
            var disposicao = new ContentDispositionHeaderValue("inline");
            disposicao.SetHttpFileName(arquivo.NomeArquivo);
            contexto.Response.Headers.ContentDisposition = disposicao.ToString();
            contexto.Response.Headers.CacheControl = "private, no-store";
            return Results.Stream(arquivo.Conteudo, arquivo.TipoConteudo);
        });

        return app;
    }

    private sealed class RequestSizeLimitMetadata(long limite) : IRequestSizeLimitMetadata
    {
        public long? MaxRequestBodySize => limite;
    }
}
