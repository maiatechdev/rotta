using System.Globalization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Rotta.Api.Http;

namespace Rotta.Api.Seguranca;

/// <summary>
/// Limite de tentativas no login, por endereço IP. A mensagem é a mesma para qualquer e-mail,
/// para não revelar quais existem. <c>Login:TentativasPorMinuto</c> ajusta o limite (padrão 5).
/// </summary>
public static class LimiteDeTentativas
{
    public const string PoliticaLogin = "login";

    public static IServiceCollection AddLimiteDeTentativas(this IServiceCollection services, IConfiguration configuracao)
    {
        var porMinuto = int.TryParse(configuracao["Login:TentativasPorMinuto"], CultureInfo.InvariantCulture, out var valor) ? valor : 5;

        return services.AddRateLimiter(opcoes =>
        {
            opcoes.AddPolicy(PoliticaLogin, contexto =>
                RateLimitPartition.GetFixedWindowLimiter(
                    contexto.Connection.RemoteIpAddress?.ToString() ?? "sem-ip",
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = porMinuto,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0,
                    }));

            opcoes.OnRejected = async (rejeicao, ct) =>
            {
                if (rejeicao.Lease.TryGetMetadata(MetadataName.RetryAfter, out var espera))
                    rejeicao.HttpContext.Response.Headers.RetryAfter =
                        ((int)Math.Ceiling(espera.TotalSeconds)).ToString(CultureInfo.InvariantCulture);
                await Problemas.EscreverAsync(rejeicao.HttpContext, StatusCodes.Status429TooManyRequests);
            };
        });
    }
}
