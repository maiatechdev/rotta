using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Rotta.Domain.Auditoria;
using Rotta.Domain.Organizacoes;
using Rotta.Domain.Projetos;

namespace Rotta.Infrastructure.Dados.Configuracoes;

internal sealed class EventoAuditoriaConfig : IEntityTypeConfiguration<EventoAuditoria>
{
    public void Configure(EntityTypeBuilder<EventoAuditoria> b)
    {
        b.ToTable("eventos_auditoria");
        b.HasKey(e => e.Id);
        b.Property(e => e.Id).HasMaxLength(64);
        b.Property(e => e.Tipo).HasMaxLength(60).IsRequired();
        b.Property(e => e.Texto).HasMaxLength(500).IsRequired();
        // Sem cascata: a auditoria não some quando um registro é apagado.
        b.HasOne<Organizacao>().WithMany().HasForeignKey(e => e.InstitutoId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<Projeto>().WithMany().HasForeignKey(e => e.ProjetoId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<Entrega>().WithMany().HasForeignKey(e => e.EntregaId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<Usuario>().WithMany().HasForeignKey(e => e.AtorId).OnDelete(DeleteBehavior.Restrict);
        b.HasIndex(e => new { e.ProjetoId, e.Em });
        b.HasIndex(e => new { e.InstitutoId, e.Em });
    }
}
