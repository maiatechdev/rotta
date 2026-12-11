using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Rotta.Domain.Comum;
using Rotta.Domain.Organizacoes;
using Rotta.Domain.Projetos;

namespace Rotta.Infrastructure.Dados.Configuracoes;

internal sealed class ProjetoConfig : IEntityTypeConfiguration<Projeto>
{
    public void Configure(EntityTypeBuilder<Projeto> b)
    {
        b.ToTable("projetos");
        b.HasKey(p => p.Id);
        b.Property(p => p.Id).HasMaxLength(64);
        b.Property(p => p.Nome).HasMaxLength(200).IsRequired();
        b.Property(p => p.Financiador).ComoRotulo(b, Rotulos.Financiador, "projetos", "financiador");
        b.Property(p => p.Status).ComoRotulo(b, Rotulos.StatusProjeto, "projetos", "status");
        b.HasOne<Organizacao>().WithMany().HasForeignKey(p => p.InstitutoId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<Organizacao>().WithMany().HasForeignKey(p => p.EmpresaId).OnDelete(DeleteBehavior.Restrict);
        b.HasIndex(p => p.InstitutoId);
        b.HasIndex(p => p.EmpresaId);
        b.ToTable(t =>
        {
            t.HasCheckConstraint("ck_projetos_periodo", "fim >= inicio");
            t.HasCheckConstraint("ck_projetos_trl", "trl_atual BETWEEN 1 AND 9 AND trl_meta BETWEEN trl_atual AND 9");
        });

        b.HasMany(p => p.Participacoes).WithOne().HasForeignKey(x => x.ProjetoId).OnDelete(DeleteBehavior.Cascade);
        b.Navigation(p => p.Participacoes).UsePropertyAccessMode(PropertyAccessMode.Field);
        b.HasMany(p => p.Marcos).WithOne().HasForeignKey(m => m.ProjetoId).OnDelete(DeleteBehavior.Cascade);
        b.Navigation(p => p.Marcos).UsePropertyAccessMode(PropertyAccessMode.Field);
    }
}

internal sealed class ParticipacaoConfig : IEntityTypeConfiguration<Participacao>
{
    public void Configure(EntityTypeBuilder<Participacao> b)
    {
        b.ToTable("participacoes");
        b.HasKey(p => new { p.ProjetoId, p.UsuarioId });
        b.HasOne<Usuario>().WithMany().HasForeignKey(p => p.UsuarioId).OnDelete(DeleteBehavior.Cascade);
        b.HasIndex(p => p.UsuarioId);
    }
}

internal sealed class MarcoConfig : IEntityTypeConfiguration<Marco>
{
    public void Configure(EntityTypeBuilder<Marco> b)
    {
        b.ToTable("marcos");
        b.HasKey(m => m.Id);
        b.Property(m => m.Id).HasMaxLength(64);
        b.Property(m => m.Titulo).HasMaxLength(200).IsRequired();
        b.HasIndex(m => new { m.ProjetoId, m.Ordem }).IsUnique();
        b.ToTable(t => t.HasCheckConstraint("ck_marcos_ordem", "ordem >= 1"));
    }
}

internal sealed class EntregaConfig : IEntityTypeConfiguration<Entrega>
{
    public void Configure(EntityTypeBuilder<Entrega> b)
    {
        b.ToTable("entregas");
        b.HasKey(e => e.Id);
        b.Property(e => e.Id).HasMaxLength(64);
        b.Property(e => e.Titulo).HasMaxLength(200).IsRequired();
        b.Property(e => e.Descricao).HasMaxLength(4000).IsRequired();
        b.Property(e => e.Estado).ComoRotulo(b, Rotulos.EstadoEntrega, "entregas", "estado");
        // Controle de concorrência pela coluna de sistema xmin do PostgreSQL (não cria coluna):
        // duas decisões ou dois envios simultâneos na mesma entrega não passam os dois.
        b.Property<uint>("Versao").IsRowVersion();
        b.HasOne<Projeto>().WithMany().HasForeignKey(e => e.ProjetoId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne<Marco>().WithMany().HasForeignKey(e => e.MarcoId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne<Usuario>().WithMany().HasForeignKey(e => e.ResponsavelId).OnDelete(DeleteBehavior.Restrict);
        b.HasIndex(e => e.ProjetoId);
        b.HasIndex(e => e.MarcoId);
        b.HasIndex(e => e.ResponsavelId);

        b.HasMany(e => e.Evidencias).WithOne().HasForeignKey(x => x.EntregaId).OnDelete(DeleteBehavior.Cascade);
        b.Navigation(e => e.Evidencias).UsePropertyAccessMode(PropertyAccessMode.Field);
        b.HasMany(e => e.Comentarios).WithOne().HasForeignKey(x => x.EntregaId).OnDelete(DeleteBehavior.Cascade);
        b.Navigation(e => e.Comentarios).UsePropertyAccessMode(PropertyAccessMode.Field);
        b.HasMany(e => e.Decisoes).WithOne().HasForeignKey(x => x.EntregaId).OnDelete(DeleteBehavior.Cascade);
        b.Navigation(e => e.Decisoes).UsePropertyAccessMode(PropertyAccessMode.Field);

        b.Ignore(e => e.AceitaEvidencia);
        b.Ignore(e => e.AguardaDecisao);
        b.Ignore(e => e.DecisaoVigente);
    }
}

internal sealed class EvidenciaConfig : IEntityTypeConfiguration<Evidencia>
{
    public void Configure(EntityTypeBuilder<Evidencia> b)
    {
        b.ToTable("evidencias");
        b.HasKey(e => e.Id);
        b.Property(e => e.Id).HasMaxLength(64);
        b.Property(e => e.NomeArquivo).HasMaxLength(255).IsRequired();
        b.Property(e => e.TipoConteudo).HasMaxLength(120).IsRequired();
        b.Property(e => e.ChaveArmazenamento).HasMaxLength(200);
        b.Property(e => e.Descricao).HasMaxLength(2000).IsRequired();
        b.HasOne<Usuario>().WithMany().HasForeignKey(e => e.EnviadaPorId).OnDelete(DeleteBehavior.Restrict);
        b.HasIndex(e => e.ChaveArmazenamento).IsUnique();
        b.ToTable(t => t.HasCheckConstraint("ck_evidencias_tamanho", "tamanho_bytes > 0 AND tamanho_bytes <= 20971520"));
    }
}

internal sealed class ComentarioConfig : IEntityTypeConfiguration<Comentario>
{
    public void Configure(EntityTypeBuilder<Comentario> b)
    {
        b.ToTable("comentarios");
        b.HasKey(c => c.Id);
        b.Property(c => c.Id).HasMaxLength(64);
        b.Property(c => c.Texto).HasMaxLength(4000).IsRequired();
        b.HasOne<Usuario>().WithMany().HasForeignKey(c => c.AutorId).OnDelete(DeleteBehavior.Restrict);
    }
}

internal sealed class DecisaoConfig : IEntityTypeConfiguration<Decisao>
{
    public void Configure(EntityTypeBuilder<Decisao> b)
    {
        b.ToTable("decisoes");
        b.HasKey(d => d.Id);
        b.Property(d => d.Id).HasMaxLength(64);
        b.Property(d => d.Tipo).ComoRotulo(b, Rotulos.TipoDecisao, "decisoes", "tipo");
        b.Property(d => d.Motivo).HasMaxLength(4000);
        b.HasOne<Usuario>().WithMany().HasForeignKey(d => d.PorId).OnDelete(DeleteBehavior.Restrict);
        // Devolução exige motivo também no banco.
        b.ToTable(t => t.HasCheckConstraint("ck_decisoes_motivo",
            "tipo <> 'Devolvida' OR (motivo IS NOT NULL AND length(btrim(motivo)) > 0)"));
    }
}
