using System.Security.Cryptography;
using System.Text;

namespace Rotta.Infrastructure.Gestao;

/// <summary>
/// Token do link de convite: 32 bytes aleatórios (256 bits) em Base64 de URL. O banco guarda só
/// o SHA-256 dele. Como o token é aleatório e longo, um hash rápido basta (não é senha).
/// </summary>
internal static class TokenConvite
{
    public static string Novo() =>
        Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    public static string Hash(string token) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}
