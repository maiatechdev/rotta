using Rotta.Api.Http;
using Rotta.Api.Seguranca;
using Rotta.Application.Convites;
using Rotta.Application.Gestao;

namespace Rotta.Api.Endpoints;

/// <summary>Novo projeto, nova entrega, organização e convites (#61), conforme docs/api/openapi.yaml.</summary>
public static class GestaoEndpoints
{
    /// <summary>Convite criado, com o token do link (só nesta resposta; o banco guarda o hash).</summary>
    public sealed record ConviteCriado(string Id, string Email, string Papel,
        [property: System.Text.Json.Serialization.JsonIgnore(Condition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull)] string? EmpresaNome, string EnviadoEm, string ExpiraEm, string Token);

    public static IEndpointRouteBuilder MapGestao(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/projetos", async (NovoProjetoPedido pedido, IServicoGestao servico, CancellationToken ct) =>
        {
            var projeto = await servico.CriarProjetoAsync(pedido, ct);
            return Results.Created($"/api/projetos/{projeto.Id}", projeto);
        });

        app.MapPost("/api/projetos/{projetoId}/entregas", async (string projetoId, NovaEntregaPedido pedido, IServicoGestao servico, CancellationToken ct) =>
            await servico.CriarEntregaAsync(projetoId, pedido, ct) is { } entrega
                ? Results.Created($"/api/entregas/{entrega.Id}", entrega)
                : Problemas.Com(StatusCodes.Status404NotFound, "Você não tem acesso a este projeto ou ele não existe."));

        app.MapGet("/api/organizacao", async (IServicoGestao servico, CancellationToken ct) =>
            Results.Ok(await servico.OrganizacaoAsync(ct)));

        app.MapPost("/api/organizacao/convites", async (NovoConvitePedido pedido, IServicoGestao servico, CancellationToken ct) =>
        {
            var (c, link) = await servico.ConvidarAsync(pedido, ct);
            return Results.Created("/api/organizacao", new ConviteCriado(c.Id, c.Email, c.Papel, c.EmpresaNome, c.EnviadoEm, c.ExpiraEm, link.Token));
        });

        app.MapPost("/api/organizacao/convites/{conviteId}/link", async (string conviteId, IServicoGestao servico, CancellationToken ct) =>
            await servico.GerarLinkAsync(conviteId, ct) is { } link
                ? Results.Ok(link)
                : Problemas.Com(StatusCodes.Status404NotFound, "Este convite não existe mais ou já foi usado. Convide a pessoa de novo."));

        // Quem aceita ainda não tem conta: rota anônima. O antiforgery global vale aqui também,
        // e o limite de tentativas do login protege o hash de senha de abuso.
        app.MapPost("/api/convites/aceite", async (AceitePedido pedido, IServicoConvites servico, CancellationToken ct) =>
            await servico.AceitarAsync(pedido, ct) is { } aceite
                ? Results.Created("/api/sessao", aceite)
                : Problemas.Com(StatusCodes.Status404NotFound, "Este link de convite não vale mais. Peça um link novo à gestão do projeto."))
            .AllowAnonymous().RequireRateLimiting(LimiteDeTentativas.PoliticaLogin);

        return app;
    }
}
