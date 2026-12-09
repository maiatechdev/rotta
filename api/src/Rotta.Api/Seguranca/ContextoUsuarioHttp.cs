using System.Security.Claims;
using Rotta.Application.Abstracoes;
using Rotta.Domain.Comum;
using Rotta.Infrastructure.Identidade;

namespace Rotta.Api.Seguranca;

/// <summary>
/// Contexto do usuário lido das claims do cookie de sessão. Nada vem de cabeçalho ou corpo
/// enviado pelo navegador. O cookie é cifrado e assinado pelo servidor (Data Protection).
/// </summary>
public sealed class ContextoUsuarioHttp(IHttpContextAccessor acesso) : IContextoUsuario
{
    private ClaimsPrincipal? Principal =>
        acesso.HttpContext?.User is { Identity.IsAuthenticated: true } usuario ? usuario : null;

    public string? UsuarioId => Principal?.FindFirstValue(ClaimTypes.NameIdentifier);

    public string? OrganizacaoId => Principal?.FindFirstValue(ReivindicacoesRotta.Organizacao);

    public Papel? Papel
    {
        get
        {
            var rotulo = Principal?.FindFirstValue(ReivindicacoesRotta.Papel);
            var par = Rotulos.Papel.FirstOrDefault(p => p.Value == rotulo);
            return rotulo is null || par.Value is null ? null : par.Key;
        }
    }
}
