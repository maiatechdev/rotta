using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Rotta.Domain.Comum;
using Rotta.Domain.Organizacoes;

namespace Rotta.Infrastructure.Dados.Configuracoes;

internal sealed class OrganizacaoConfig : IEntityTypeConfiguration<Organizacao>
{
    public void Configure(EntityTypeBuilder<Organizacao> b)
    {
        b.ToTable("organizacoes");
        b.HasKey(o => o.Id);
        b.Property(o => o.Id).HasMaxLength(64);
        b.Property(o => o.Nome).HasMaxLength(200).IsRequired();
        b.Property(o => o.Tipo).ComoRotulo(b, Rotulos.TipoOrganizacao, "organizacoes", "tipo");
    }
}

internal sealed class UsuarioConfig : IEntityTypeConfiguration<Usuario>
{
    public void Configure(EntityTypeBuilder<Usuario> b)
    {
        b.ToTable("usuarios");
        b.HasKey(u => u.Id);
        b.Property(u => u.Id).HasMaxLength(64);
        b.Property(u => u.Nome).HasMaxLength(200).IsRequired();
        b.Property(u => u.Email).HasMaxLength(254).IsRequired();
        b.HasIndex(u => u.Email).IsUnique();
        b.HasMany(u => u.Vinculos).WithOne().HasForeignKey(v => v.UsuarioId).OnDelete(DeleteBehavior.Cascade);
        b.Navigation(u => u.Vinculos).UsePropertyAccessMode(PropertyAccessMode.Field);
    }
}

internal sealed class VinculoConfig : IEntityTypeConfiguration<Vinculo>
{
    public void Configure(EntityTypeBuilder<Vinculo> b)
    {
        b.ToTable("vinculos");
        // Uma pessoa pode ter vínculo com várias organizações, mas um só por organização.
        b.HasKey(v => new { v.UsuarioId, v.OrganizacaoId });
        b.Property(v => v.Papel).ComoRotulo(b, Rotulos.Papel, "vinculos", "papel");
        b.Property(v => v.Cargo).HasMaxLength(120).IsRequired();
        b.HasOne(v => v.Organizacao).WithMany().HasForeignKey(v => v.OrganizacaoId).OnDelete(DeleteBehavior.Restrict);
    }
}

internal sealed class ConviteConfig : IEntityTypeConfiguration<Convite>
{
    public void Configure(EntityTypeBuilder<Convite> b)
    {
        b.ToTable("convites");
        b.HasKey(c => c.Id);
        b.Property(c => c.Id).HasMaxLength(64);
        b.Property(c => c.Email).HasMaxLength(254).IsRequired();
        b.Property(c => c.Papel).ComoRotulo(b, Rotulos.Papel, "convites", "papel");
        b.HasOne<Organizacao>().WithMany().HasForeignKey(c => c.InstitutoId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<Organizacao>().WithMany().HasForeignKey(c => c.EmpresaId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<Usuario>().WithMany().HasForeignKey(c => c.CriadoPorId).OnDelete(DeleteBehavior.Restrict);
        b.HasIndex(c => new { c.InstitutoId, c.Email });
        b.Property(c => c.TokenHash).HasMaxLength(64);
        b.HasIndex(c => c.TokenHash).IsUnique();
        b.ToTable(t => t.HasCheckConstraint("ck_convites_empresa",
            "(papel = 'RepresentanteEmpresa') = (empresa_id IS NOT NULL)"));
    }
}
