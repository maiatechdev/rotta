using Microsoft.AspNetCore.Identity;
using Rotta.Api.Http;

namespace Rotta.Api.Seguranca;

/// <summary>
/// Sessão em cookie do ASP.NET Core Identity (CLAUDE.md, seção 8; ADR 2026-12-09-sessao-em-cookie).
/// HttpOnly, Secure e SameSite=Strict. Nenhum token fica guardado no navegador.
/// </summary>
public static class Sessao
{
    public const string NomeCookie = "rotta.sessao";

    public static IServiceCollection AddSessaoEmCookie(this IServiceCollection services)
    {
        services.AddAuthentication(IdentityConstants.ApplicationScheme).AddIdentityCookies();
        services.ConfigureApplicationCookie(opcoes =>
        {
            opcoes.Cookie.Name = NomeCookie;
            opcoes.Cookie.HttpOnly = true;
            opcoes.Cookie.SecurePolicy = CookieSecurePolicy.Always;
            opcoes.Cookie.SameSite = SameSiteMode.Strict;
            opcoes.ExpireTimeSpan = TimeSpan.FromHours(8);
            opcoes.SlidingExpiration = true;

            // API: sem redirecionar para página de login. Responde 401 e 403 em ProblemDetails.
            opcoes.Events.OnRedirectToLogin = contexto =>
                Problemas.EscreverAsync(contexto.HttpContext, StatusCodes.Status401Unauthorized);
            opcoes.Events.OnRedirectToAccessDenied = contexto =>
                Problemas.EscreverAsync(contexto.HttpContext, StatusCodes.Status403Forbidden);
        });

        // Toda rota exige sessão, a menos que diga AllowAnonymous: seguro por padrão.
        services.AddAuthorizationBuilder()
            .SetFallbackPolicy(new Microsoft.AspNetCore.Authorization.AuthorizationPolicyBuilder()
                .RequireAuthenticatedUser()
                .Build());

        return services;
    }
}
