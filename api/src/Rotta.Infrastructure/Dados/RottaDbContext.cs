using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Rotta.Domain.Auditoria;
using Rotta.Domain.Organizacoes;
using Rotta.Domain.Projetos;
using Rotta.Infrastructure.Identidade;

namespace Rotta.Infrastructure.Dados;

/// <summary>
/// Banco da Rotta. Herda as tabelas de conta do ASP.NET Identity (sem papéis do Identity:
/// o papel vem do vínculo com a organização).
/// </summary>
public class RottaDbContext(DbContextOptions<RottaDbContext> opcoes) : IdentityUserContext<ContaUsuario>(opcoes)
{
    public DbSet<Organizacao> Organizacoes => Set<Organizacao>();
    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Vinculo> Vinculos => Set<Vinculo>();
    public DbSet<Convite> Convites => Set<Convite>();
    public DbSet<Projeto> Projetos => Set<Projeto>();
    public DbSet<Participacao> Participacoes => Set<Participacao>();
    public DbSet<Marco> Marcos => Set<Marco>();
    public DbSet<Entrega> Entregas => Set<Entrega>();
    public DbSet<Evidencia> Evidencias => Set<Evidencia>();
    public DbSet<Comentario> Comentarios => Set<Comentario>();
    public DbSet<Decisao> Decisoes => Set<Decisao>();
    public DbSet<EventoAuditoria> EventosAuditoria => Set<EventoAuditoria>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(RottaDbContext).Assembly);
    }
}
