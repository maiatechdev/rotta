using System.Globalization;
using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Rotta.Application.Abstracoes;
using Rotta.Application.Sessao;
using Rotta.Domain.Comum;
using Rotta.Domain.Organizacoes;
using Rotta.Infrastructure.Dados;

namespace Rotta.Infrastructure.Identidade;

public sealed class ServicoSessao(
    RottaDbContext db,
    UserManager<ContaUsuario> contas,
    SignInManager<ContaUsuario> entrada,
    IPasswordHasher<ContaUsuario> hasher,
    IRelogio relogio) : IServicoSessao
{
    // Hash calculado uma vez, usado quando o e-mail não existe: o tempo de resposta fica
    // parecido com o de uma senha errada, e não denuncia quais e-mails existem.
    private static string? _hashFicticio;

    public async Task<(ResultadoEntrada, SessaoDto?)> EntrarAsync(string email, string senha, CancellationToken ct)
    {
        var conta = await contas.FindByEmailAsync(email.Trim());
        if (conta is null)
        {
            var ficticia = new ContaUsuario();
            _hashFicticio ??= hasher.HashPassword(ficticia, Guid.NewGuid().ToString());
            hasher.VerifyHashedPassword(ficticia, _hashFicticio, senha);
            return (ResultadoEntrada.CredenciaisInvalidas, null);
        }

        var conferencia = await entrada.CheckPasswordSignInAsync(conta, senha, lockoutOnFailure: false);
        if (!conferencia.Succeeded) return (ResultadoEntrada.CredenciaisInvalidas, null);

        var vinculo = await VinculoAtivoAsync(conta.Id, null, ct);
        if (vinculo is null) return (ResultadoEntrada.CredenciaisInvalidas, null);

        await entrada.SignInWithClaimsAsync(conta, isPersistent: false,
            [
                new Claim(ReivindicacoesRotta.Organizacao, vinculo.OrganizacaoId),
                new Claim(ReivindicacoesRotta.Papel, Rotulos.Papel[vinculo.Papel]),
            ]);

        return (ResultadoEntrada.Sucesso, await ObterAsync(conta.Id, vinculo.OrganizacaoId, ct));
    }

    public Task SairAsync() => entrada.SignOutAsync();

    public async Task<SessaoDto?> ObterAsync(string usuarioId, string? organizacaoId, CancellationToken ct)
    {
        var usuario = await db.Usuarios.AsNoTracking().SingleOrDefaultAsync(u => u.Id == usuarioId, ct);
        var vinculo = await VinculoAtivoAsync(usuarioId, organizacaoId, ct);
        if (usuario is null || vinculo is null) return null;

        var pessoa = new PessoaDto(
            usuario.Id,
            usuario.Email,
            usuario.Nome,
            vinculo.Cargo,
            Rotulos.Papel[vinculo.Papel],
            vinculo.Organizacao.Nome,
            vinculo.Papel == Papel.RepresentanteEmpresa ? vinculo.OrganizacaoId : null);

        return new SessaoDto(pessoa, relogio.Hoje.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture));
    }

    /// <summary>
    /// Vínculo da organização pedida; sem pedido, o primeiro vínculo (instituto antes de empresa).
    /// A troca de organização para quem tem mais de um vínculo fica para o piloto.
    /// </summary>
    private Task<Vinculo?> VinculoAtivoAsync(string usuarioId, string? organizacaoId, CancellationToken ct) =>
        db.Vinculos.AsNoTracking()
            .Include(v => v.Organizacao)
            .Where(v => v.UsuarioId == usuarioId && (organizacaoId == null || v.OrganizacaoId == organizacaoId))
            .OrderBy(v => v.Organizacao.Tipo == TipoOrganizacao.Instituto ? 0 : 1)
            .ThenBy(v => v.OrganizacaoId)
            .FirstOrDefaultAsync(ct);
}
