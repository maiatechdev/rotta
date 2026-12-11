using Rotta.Api.Http;
using Rotta.Application.Entregas;

namespace Rotta.Api.Endpoints;

/// <summary>Decisão da empresa e comentários (#58), conforme docs/api/openapi.yaml.</summary>
public static class EntregasEndpoints
{
    private const string MensagemNaoEncontrada = "Você não tem acesso a esta entrega ou ela não existe.";

    public sealed record PedidoDecisao(string? Decisao, string? Comentario);

    public sealed record PedidoComentario(string? Texto);

    public static IEndpointRouteBuilder MapEntregas(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/entregas/{entregaId}/decisao", async (string entregaId, PedidoDecisao pedido, IServicoEntregas servico, CancellationToken ct) =>
        {
            var entrega = await servico.DecidirAsync(entregaId, pedido.Decisao, pedido.Comentario, ct);
            return entrega is null
                ? Problemas.Com(StatusCodes.Status404NotFound, MensagemNaoEncontrada)
                : Results.Ok(entrega);
        });

        app.MapPost("/api/entregas/{entregaId}/comentarios", async (string entregaId, PedidoComentario pedido, IServicoEntregas servico, CancellationToken ct) =>
        {
            var entrega = await servico.ComentarAsync(entregaId, pedido.Texto, ct);
            return entrega is null
                ? Problemas.Com(StatusCodes.Status404NotFound, MensagemNaoEncontrada)
                : Results.Created($"/api/entregas/{entregaId}", entrega);
        });

        return app;
    }
}
