using Microsoft.AspNetCore.Diagnostics;
using Rotta.Application.Comum;
using Rotta.Domain.Comum;

namespace Rotta.Api.Http;

/// <summary>
/// Traduz as exceções de negócio em ProblemDetails com a mensagem para a interface:
/// sem permissão vira 403; regra violada (estado mudou) vira 409; dado inválido (campo vazio) vira 422.
/// O resto cai no 500 padrão, sem detalhes internos na resposta.
/// </summary>
public sealed class TratamentoDeErros : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext contexto, Exception erro, CancellationToken ct)
    {
        var (status, mensagem) = erro switch
        {
            SemPermissaoException e => (StatusCodes.Status403Forbidden, e.Message),
            RegraVioladaException e => (StatusCodes.Status409Conflict, e.Message),
            DadoInvalidoException e => (StatusCodes.Status422UnprocessableEntity, e.Message),
            _ => (0, null),
        };
        if (status == 0) return false;

        await Problemas.EscreverAsync(contexto, status, mensagem);
        return true;
    }
}
