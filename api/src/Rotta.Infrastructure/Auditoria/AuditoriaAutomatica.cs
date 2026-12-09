using Microsoft.EntityFrameworkCore;
using Rotta.Domain.Auditoria;
using Rotta.Domain.Comum;
using Rotta.Domain.Organizacoes;
using Rotta.Domain.Projetos;
using Rotta.Infrastructure.Dados;

namespace Rotta.Infrastructure.Auditoria;

/// <summary>
/// Gera o <see cref="EventoAuditoria"/> de cada ação relevante a partir do que está sendo
/// gravado, dentro do mesmo SaveChanges (e, portanto, da mesma transação). Assim nenhum caso
/// de uso precisa lembrar de auditar, e não existe ação gravada sem o evento.
///
/// Ações auditadas: envio de evidência, aprovação, devolução, comentário, convite, criação de
/// projeto e criação de entrega. Os textos seguem o Histórico do protótipo.
/// Sem usuário na sessão (seed, tarefas internas), nada é gerado: o seed grava o próprio histórico.
/// </summary>
internal static class AuditoriaAutomatica
{
    public static class Tipos
    {
        public const string EvidenciaEnviada = "evidencia.enviada";
        public const string EntregaAprovada = "entrega.aprovada";
        public const string EntregaDevolvida = "entrega.devolvida";
        public const string ComentarioCriado = "comentario.criado";
        public const string ConviteEnviado = "convite.enviado";
        public const string ProjetoCriado = "projeto.criado";
        public const string EntregaCriada = "entrega.criada";
    }

    /// <summary>Recusa alterar ou apagar evento: a auditoria só aceita inserção.</summary>
    public static void GarantirSomenteInsercao(RottaDbContext db)
    {
        var alterados = db.ChangeTracker.Entries<EventoAuditoria>()
            .Any(e => e.State is EntityState.Modified or EntityState.Deleted);
        if (alterados)
            throw new InvalidOperationException("A auditoria só aceita inserção: eventos não podem ser alterados nem apagados.");
    }

    public static async Task RegistrarAsync(RottaDbContext db, string? atorId, DateTimeOffset agora, CancellationToken ct)
    {
        if (atorId is null) return;

        var novos = db.ChangeTracker.Entries()
            .Where(e => e.State == EntityState.Added)
            .Select(e => e.Entity)
            .ToList();
        if (novos.Count == 0 || novos.All(n => n is EventoAuditoria)) return;

        var ator = await NomeCurtoAsync(db, atorId, ct);
        var eventos = new List<EventoAuditoria>();

        async Task Registrar(string tipo, string projetoId, string? entregaId, string texto)
        {
            var institutoId = await InstitutoDoProjetoAsync(db, projetoId, ct);
            eventos.Add(new EventoAuditoria(Ids.Novo(), institutoId, projetoId, entregaId, atorId, tipo, texto, agora));
        }

        var entregasComDecisao = novos.OfType<Decisao>().Select(d => d.EntregaId).ToHashSet();

        foreach (var projeto in novos.OfType<Projeto>())
            await Registrar(Tipos.ProjetoCriado, projeto.Id, null, $"{ator} criou o projeto \"{projeto.Nome}\"");

        foreach (var entrega in novos.OfType<Entrega>())
            await Registrar(Tipos.EntregaCriada, entrega.ProjetoId, entrega.Id, $"{ator} cadastrou \"{entrega.Titulo}\"");

        foreach (var evidencia in novos.OfType<Evidencia>())
        {
            var entrega = await EntregaAsync(db, evidencia.EntregaId, ct);
            await Registrar(Tipos.EvidenciaEnviada, entrega.ProjetoId, entrega.Id, $"{ator} enviou \"{entrega.Titulo}\" para aprovação");
        }

        foreach (var decisao in novos.OfType<Decisao>())
        {
            var entrega = await EntregaAsync(db, decisao.EntregaId, ct);
            var (tipo, verbo) = decisao.Tipo == TipoDecisao.Aprovada
                ? (Tipos.EntregaAprovada, "aprovou")
                : (Tipos.EntregaDevolvida, "devolveu");
            await Registrar(tipo, entrega.ProjetoId, entrega.Id, $"{ator} {verbo} \"{entrega.Titulo}\"");
        }

        // O comentário que acompanha uma decisão já está no evento da decisão.
        foreach (var comentario in novos.OfType<Comentario>().Where(c => !entregasComDecisao.Contains(c.EntregaId)))
        {
            var entrega = await EntregaAsync(db, comentario.EntregaId, ct);
            await Registrar(Tipos.ComentarioCriado, entrega.ProjetoId, entrega.Id, $"{ator} comentou em \"{entrega.Titulo}\"");
        }

        foreach (var convite in novos.OfType<Convite>())
        {
            eventos.Add(new EventoAuditoria(Ids.Novo(), convite.InstitutoId, null, null, atorId, Tipos.ConviteEnviado,
                $"{ator} convidou {convite.Email} como {Rotulos.Papel[convite.Papel]}", agora));
        }

        db.EventosAuditoria.AddRange(eventos);
    }

    private static async Task<string> NomeCurtoAsync(RottaDbContext db, string usuarioId, CancellationToken ct)
    {
        var nome = db.ChangeTracker.Entries<Usuario>().FirstOrDefault(e => e.Entity.Id == usuarioId)?.Entity.Nome
                   ?? await db.Usuarios.Where(u => u.Id == usuarioId).Select(u => u.Nome).FirstOrDefaultAsync(ct)
                   ?? usuarioId;
        return nome.Split(' ', StringSplitOptions.RemoveEmptyEntries)[0];
    }

    // Consultas internas: a auditoria precisa achar o projeto mesmo que o filtro de
    // visibilidade o esconda (por exemplo, um projeto recém-criado ainda não gravado).
    private static async Task<Entrega> EntregaAsync(RottaDbContext db, string entregaId, CancellationToken ct) =>
        db.ChangeTracker.Entries<Entrega>().FirstOrDefault(e => e.Entity.Id == entregaId)?.Entity
        ?? await db.Entregas.IgnoreQueryFilters().AsNoTracking().SingleAsync(e => e.Id == entregaId, ct);

    private static async Task<string> InstitutoDoProjetoAsync(RottaDbContext db, string projetoId, CancellationToken ct) =>
        db.ChangeTracker.Entries<Projeto>().FirstOrDefault(e => e.Entity.Id == projetoId)?.Entity.InstitutoId
        ?? await db.Projetos.IgnoreQueryFilters().Where(p => p.Id == projetoId).Select(p => p.InstitutoId).SingleAsync(ct);
}
