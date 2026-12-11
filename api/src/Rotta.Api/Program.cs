using Rotta.Api.Endpoints;
using Rotta.Api.Http;
using Rotta.Api.Seguranca;
using Rotta.Infrastructure;
using Rotta.Infrastructure.Dados;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddProblemDetails(opcoes =>
    opcoes.CustomizeProblemDetails = contexto =>
    {
        var status = contexto.ProblemDetails.Status ?? contexto.HttpContext.Response.StatusCode;
        contexto.ProblemDetails.Extensions.TryAdd("mensagem", MensagensPadrao.Para(status));
    });

builder.Services.AddExceptionHandler<TratamentoDeErros>();
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<Rotta.Application.Abstracoes.IContextoUsuario, ContextoUsuarioHttp>();
builder.Services.AddInfraestrutura(builder.Configuration);
builder.Services.AddSessaoEmCookie();
builder.Services.AddAntiforgeryRotta();
builder.Services.AddLimiteDeTentativas(builder.Configuration);
builder.Services.AddProxyConfiavel(builder.Configuration);

var app = builder.Build();

// Migrations e seed de demonstração: só em Development e Demonstracao, com Banco:SeedDemonstracao=true.
await PreparacaoBanco.PrepararAsync(app.Services);

// Primeiro de tudo: o esquema e o IP do cliente vêm dos proxies confiáveis (Proxy:Saltos).
var atrasDeProxy = Proxy.Saltos(app.Configuration) is not null;
if (atrasDeProxy) app.UseForwardedHeaders();

app.UseExceptionHandler();
app.UseStatusCodePages();

if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
    // Atrás da Render, a borda já redireciona HTTP para HTTPS; redirecionar aqui também
    // quebraria a verificação de saúde, que chega por HTTP dentro da rede da Render.
    if (!atrasDeProxy) app.UseHttpsRedirection();
}

app.UseCabecalhosSeguranca();
app.UseRouting();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAntiforgeryGlobal();
app.UseAuthorization();

// Verificação de saúde para a hospedagem. Fora de /api: não faz parte do contrato do front.
app.MapGet("/saude", () => Results.Ok(new { status = "ok" })).AllowAnonymous();
app.MapSessao();
app.MapLeitura();
app.MapEvidencias();
app.MapEntregas();
app.MapGestao();

await app.RunAsync();

/// <summary>Exposto para os testes de integração (WebApplicationFactory).</summary>
public partial class Program;
