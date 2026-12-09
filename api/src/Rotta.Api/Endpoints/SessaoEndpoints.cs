using System.Security.Claims;
using Rotta.Api.Http;
using Rotta.Api.Seguranca;
using Rotta.Application.Sessao;
using Rotta.Infrastructure.Identidade;

namespace Rotta.Api.Endpoints;

public static class SessaoEndpoints
{
    public sealed record Login(string? Email, string? Senha);

    public static IEndpointRouteBuilder MapSessao(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/antiforgery", (HttpContext contexto) =>
        {
            Antiforgery.EntregarToken(contexto);
            return Results.NoContent();
        }).AllowAnonymous();

        app.MapPost("/api/sessao", async (Login login, IServicoSessao sessao, HttpContext contexto, CancellationToken ct) =>
        {
            if (string.IsNullOrWhiteSpace(login.Email) || string.IsNullOrEmpty(login.Senha))
                return Problemas.Com(StatusCodes.Status422UnprocessableEntity, "Preencha o e-mail e a senha.");

            var (resultado, dados) = await sessao.EntrarAsync(login.Email, login.Senha, ct);
            return resultado == ResultadoEntrada.Sucesso
                ? Results.Ok(dados)
                : Problemas.Com(StatusCodes.Status401Unauthorized, "E-mail ou senha incorretos. Confira os dados e tente de novo.");
        }).AllowAnonymous().RequireRateLimiting(LimiteDeTentativas.PoliticaLogin);

        app.MapGet("/api/sessao", async (ClaimsPrincipal usuario, IServicoSessao sessao, CancellationToken ct) =>
        {
            var dados = await sessao.ObterAsync(
                usuario.FindFirstValue(ClaimTypes.NameIdentifier)!,
                usuario.FindFirstValue(ReivindicacoesRotta.Organizacao),
                ct);
            return dados is null ? Problemas.Com(StatusCodes.Status401Unauthorized) : Results.Ok(dados);
        });

        app.MapDelete("/api/sessao", async (IServicoSessao sessao) =>
        {
            await sessao.SairAsync();
            return Results.NoContent();
        });

        return app;
    }
}
