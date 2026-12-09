using Rotta.Api.Http;
using Rotta.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddProblemDetails(opcoes =>
    opcoes.CustomizeProblemDetails = contexto =>
    {
        var status = contexto.ProblemDetails.Status ?? contexto.HttpContext.Response.StatusCode;
        contexto.ProblemDetails.Extensions.TryAdd("mensagem", MensagensPadrao.Para(status));
    });

builder.Services.AddInfraestrutura(builder.Configuration);

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();

if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
    app.UseHttpsRedirection();
}

app.UseCabecalhosSeguranca();

// Verificação de saúde para a hospedagem. Fora de /api: não faz parte do contrato do front.
app.MapGet("/saude", () => Results.Ok(new { status = "ok" }));

app.Run();

/// <summary>Exposto para os testes de integração (WebApplicationFactory).</summary>
public partial class Program;
