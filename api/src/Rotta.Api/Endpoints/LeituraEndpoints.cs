using Rotta.Api.Http;
using Rotta.Application.Leitura;
using Rotta.Domain.Comum;

namespace Rotta.Api.Endpoints;

/// <summary>Leituras do fluxo da demo (#56), conforme docs/api/openapi.yaml.</summary>
public static class LeituraEndpoints
{
    public static IEndpointRouteBuilder MapLeitura(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/visao-geral", async (IConsultas consultas, CancellationToken ct) =>
            Results.Ok(await consultas.VisaoGeralAsync(ct)));

        app.MapGet("/api/projetos", async (string? financiador, string? status, IConsultas consultas, CancellationToken ct) =>
        {
            if (!TentarRotulo(financiador, Rotulos.Financiador, out var fin))
                return Problemas.Com(StatusCodes.Status422UnprocessableEntity, "Escolha um financiador da lista: EMBRAPII, ANP ou Genérico.");
            if (!TentarRotulo(status, Rotulos.StatusProjeto, out var sta))
                return Problemas.Com(StatusCodes.Status422UnprocessableEntity, "Escolha um status da lista: Planejado, Em execução, Concluindo ou Concluído.");
            return Results.Ok(await consultas.ProjetosAsync(fin, sta, ct));
        });

        app.MapGet("/api/projetos/{projetoId}", async (string projetoId, IConsultas consultas, CancellationToken ct) =>
            await consultas.ProjetoAsync(projetoId, ct) is { } projeto
                ? Results.Ok(projeto)
                : Problemas.Com(StatusCodes.Status404NotFound, "Você não tem acesso a este projeto ou ele não existe."));

        app.MapGet("/api/projetos/{projetoId}/relatorio", async (string projetoId, IConsultas consultas, CancellationToken ct) =>
            await consultas.RelatorioAsync(projetoId, ct) is { } relatorio
                ? Results.Ok(relatorio)
                : Problemas.Com(StatusCodes.Status404NotFound, "Você não tem acesso a este projeto ou ele não existe."));

        app.MapGet("/api/entregas/{entregaId}", async (string entregaId, IConsultas consultas, CancellationToken ct) =>
            await consultas.EntregaAsync(entregaId, ct) is { } entrega
                ? Results.Ok(entrega)
                : Problemas.Com(StatusCodes.Status404NotFound, "Você não tem acesso a esta entrega ou ela não existe."));

        app.MapGet("/api/minhas-entregas", async (IConsultas consultas, CancellationToken ct) =>
            Results.Ok(await consultas.MinhasEntregasAsync(ct)));

        app.MapGet("/api/pessoas", async (IConsultas consultas, CancellationToken ct) =>
            Results.Ok(await consultas.PessoasAsync(ct)));

        return app;
    }

    /// <summary>Vazio vale como "sem filtro"; valor fora da lista do contrato é inválido.</summary>
    private static bool TentarRotulo<T>(string? texto, IReadOnlyDictionary<T, string> rotulos, out T? valor) where T : struct, Enum
    {
        valor = null;
        if (string.IsNullOrWhiteSpace(texto)) return true;
        foreach (var (chave, rotulo) in rotulos)
        {
            if (rotulo == texto) { valor = chave; return true; }
        }
        return false;
    }
}
