using Microsoft.AspNetCore.Identity;

namespace Rotta.Infrastructure.Identidade;

/// <summary>
/// Credencial do ASP.NET Core Identity (hash de senha, carimbo de segurança). Tem o mesmo id
/// do <see cref="Rotta.Domain.Organizacoes.Usuario"/>; nome, papel e vínculos ficam no domínio.
/// </summary>
public class ContaUsuario : IdentityUser;
