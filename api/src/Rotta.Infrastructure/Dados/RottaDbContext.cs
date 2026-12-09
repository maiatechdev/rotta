using Microsoft.EntityFrameworkCore;
using Rotta.Domain.Auditoria;
using Rotta.Domain.Organizacoes;
using Rotta.Domain.Projetos;

namespace Rotta.Infrastructure.Dados;

public class RottaDbContext(DbContextOptions<RottaDbContext> opcoes) : DbContext(opcoes)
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

    protected override void OnModelCreating(ModelBuilder modelBuilder) =>
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(RottaDbContext).Assembly);
}
