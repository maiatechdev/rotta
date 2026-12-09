namespace Rotta.Api.Http;

/// <summary>
/// Cabeçalhos de segurança em todas as respostas (CLAUDE.md, seção 8, Configuração).
/// O HSTS fica com o <c>UseHsts</c>, fora do ambiente local.
/// </summary>
public static class CabecalhosSeguranca
{
    public static IApplicationBuilder UseCabecalhosSeguranca(this IApplicationBuilder app) =>
        app.Use(async (contexto, proximo) =>
        {
            var cabecalhos = contexto.Response.Headers;
            cabecalhos.XContentTypeOptions = "nosniff";
            cabecalhos.ContentSecurityPolicy = "default-src 'none'; frame-ancestors 'none'";
            cabecalhos["Referrer-Policy"] = "no-referrer";
            await proximo();
        });
}
