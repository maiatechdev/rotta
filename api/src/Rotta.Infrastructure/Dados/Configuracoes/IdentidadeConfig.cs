using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Rotta.Domain.Organizacoes;
using Rotta.Infrastructure.Identidade;

namespace Rotta.Infrastructure.Dados.Configuracoes;

internal sealed class ContaUsuarioConfig : IEntityTypeConfiguration<ContaUsuario>
{
    public void Configure(EntityTypeBuilder<ContaUsuario> b)
    {
        b.ToTable("contas");
        // A conta é a credencial do usuário do domínio: mesmo id, e some junto com ele.
        b.HasOne<Usuario>().WithOne().HasForeignKey<ContaUsuario>(c => c.Id).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class ContaClaimConfig : IEntityTypeConfiguration<IdentityUserClaim<string>>
{
    public void Configure(EntityTypeBuilder<IdentityUserClaim<string>> b) => b.ToTable("contas_claims");
}

internal sealed class ContaLoginConfig : IEntityTypeConfiguration<IdentityUserLogin<string>>
{
    public void Configure(EntityTypeBuilder<IdentityUserLogin<string>> b) => b.ToTable("contas_logins_externos");
}

internal sealed class ContaTokenConfig : IEntityTypeConfiguration<IdentityUserToken<string>>
{
    public void Configure(EntityTypeBuilder<IdentityUserToken<string>> b) => b.ToTable("contas_tokens");
}
