using Microsoft.EntityFrameworkCore;
using Rotta.Application.Abstracoes;
using Rotta.Application.Comum;
using Rotta.Application.Entregas;
using Rotta.Application.Leitura;
using Rotta.Domain.Comum;
using Rotta.Infrastructure.Dados;

namespace Rotta.Infrastructure.Entregas;

public sealed class ServicoEntregas(
    RottaDbContext db,
    IContextoUsuario contexto,
    IRelogio relogio,
    IConsultas consultas) : IServicoEntregas
{
    private const string MensagemMotivo = "Escreva o que precisa mudar para devolver a entrega.";
    private const string MensagemComentarioVazio = "Escreva o comentário antes de enviar.";
    private static readonly string MensagemTextoLongo = $"Escreva um texto de até {IServicoEntregas.TextoMaximo:N0} caracteres.".Replace(',', '.');

    public async Task<EntregaDto?> DecidirAsync(string entregaId, string? decisao, string? comentario, CancellationToken ct)
    {
        // 1. Existe e a pessoa enxerga. Para o representante, o filtro já limita à empresa dele.
        var entrega = await db.Entregas.Include(e => e.Decisoes).Include(e => e.Comentarios)
            .FirstOrDefaultAsync(e => e.Id == entregaId, ct);
        if (entrega is null) return null;

        // 2. Só o representante da empresa decide.
        if (contexto.Papel != Papel.RepresentanteEmpresa)
            throw new SemPermissaoException("Só o representante da empresa do projeto aprova ou devolve entregas.");

        // 3. Dados do pedido.
        var aprovar = decisao switch
        {
            "aprovar" => true,
            "devolver" => false,
            _ => throw new DadoInvalidoException("Escolha aprovar ou devolver a entrega."),
        };
        var texto = comentario?.Trim() ?? "";
        if (texto.Length > IServicoEntregas.TextoMaximo) throw new DadoInvalidoException(MensagemTextoLongo);

        // 4. Estado antes do motivo: decidir de novo uma entrega que já mudou é conflito (409),
        //    mesmo que o pedido também venha sem motivo.
        if (!entrega.AguardaDecisao)
            throw new RegraVioladaException("Esta entrega não está mais aguardando aprovação. Atualize a página para ver o estado atual.");
        if (!aprovar && texto.Length == 0) throw new DadoInvalidoException(MensagemMotivo);

        // 5. A decisão e, se houver, o comentário que a acompanha (como no protótipo). A auditoria
        //    registra só a decisão; o controle de concorrência barra duas decisões simultâneas.
        var usuario = contexto.UsuarioId!;
        var agora = relogio.Agora;
        if (aprovar) entrega.Aprovar(Ids.Novo(), usuario, agora);
        else entrega.Devolver(Ids.Novo(), usuario, texto, agora);
        if (texto.Length > 0) entrega.Comentar(Ids.Novo(), usuario, texto, agora);

        await db.SaveChangesAsync(ct);
        return await consultas.EntregaAsync(entrega.Id, ct);
    }

    public async Task<EntregaDto?> ComentarAsync(string entregaId, string? texto, CancellationToken ct)
    {
        var entrega = await db.Entregas.Include(e => e.Comentarios).FirstOrDefaultAsync(e => e.Id == entregaId, ct);
        if (entrega is null) return null;

        var limpo = texto?.Trim() ?? "";
        if (limpo.Length == 0) throw new DadoInvalidoException(MensagemComentarioVazio);
        if (limpo.Length > IServicoEntregas.TextoMaximo) throw new DadoInvalidoException(MensagemTextoLongo);

        entrega.Comentar(Ids.Novo(), contexto.UsuarioId!, limpo, relogio.Agora);
        await db.SaveChangesAsync(ct);
        return await consultas.EntregaAsync(entrega.Id, ct);
    }
}
