using System.Net;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Rotta.Api.Tests.Infra;
using Rotta.Infrastructure.Dados;
using static Rotta.Api.Tests.Infra.Estado;

namespace Rotta.Api.Tests;

/// <summary>Login, sessão em cookie e proteção CSRF (#53).</summary>
public class SessaoTests(FabricaComBanco fabrica) : IClassFixture<FabricaComBanco>
{
    private const string Senha = FabricaComBanco.SenhaDemo;

    [Fact]
    public async Task Login_valido_cria_a_sessao_e_responde_no_formato_do_contrato()
    {
        using var cliente = fabrica.NovoCliente();

        var resposta = await cliente.EntrarAsync("marina@instituto.exemplo", Senha);

        Esperado(HttpStatusCode.OK, resposta);
        var corpo = await ClienteRotta.JsonAsync(resposta);
        var usuario = corpo.GetProperty("usuario");
        Assert.Equal("marina", usuario.GetProperty("id").GetString());
        Assert.Equal("marina@instituto.exemplo", usuario.GetProperty("email").GetString());
        Assert.Equal("Marina Duarte", usuario.GetProperty("nome").GetString());
        Assert.Equal("Gestora do PMO", usuario.GetProperty("cargo").GetString());
        Assert.Equal("GestorPMO", usuario.GetProperty("papel").GetString());
        Assert.Equal("Instituto de Tecnologia Exemplo", usuario.GetProperty("organizacao").GetString());
        Assert.False(usuario.TryGetProperty("empresaId", out _));
        Assert.Equal("2026-12-01", corpo.GetProperty("hoje").GetString());
    }

    [Fact]
    public async Task Cookie_de_sessao_sai_com_HttpOnly_Secure_e_SameSite_Strict()
    {
        using var cliente = fabrica.NovoCliente();

        var resposta = await cliente.EntrarAsync("rafael@instituto.exemplo", Senha);

        var cookie = Cookies.Linha(resposta, "rotta.sessao");
        Assert.NotNull(cookie);
        Assert.True(Cookies.TemAtributo(cookie, "httponly"), cookie);
        Assert.True(Cookies.TemAtributo(cookie, "secure"), cookie);
        Assert.True(Cookies.TemAtributo(cookie, "samesite=strict"), cookie);
    }

    [Fact]
    public async Task Cookie_XSRF_TOKEN_e_legivel_pelo_front_mas_Secure_e_Strict()
    {
        using var cliente = fabrica.NovoCliente();

        var resposta = await cliente.BuscarTokenAsync();

        Esperado(HttpStatusCode.NoContent, resposta);
        var cookie = Cookies.Linha(resposta, "XSRF-TOKEN");
        Assert.NotNull(cookie);
        Assert.False(Cookies.TemAtributo(cookie, "httponly"), cookie);
        Assert.True(Cookies.TemAtributo(cookie, "secure"), cookie);
        Assert.True(Cookies.TemAtributo(cookie, "samesite=strict"), cookie);
        Assert.False(string.IsNullOrEmpty(cliente.TokenXsrf));
    }

    [Fact]
    public async Task Sessao_do_representante_traz_a_empresa()
    {
        using var cliente = fabrica.NovoCliente();
        await cliente.EntrarAsync("carlos@empresa.exemplo", Senha);

        var resposta = await cliente.SessaoAsync();

        Esperado(HttpStatusCode.OK, resposta);
        var usuario = (await ClienteRotta.JsonAsync(resposta)).GetProperty("usuario");
        Assert.Equal("RepresentanteEmpresa", usuario.GetProperty("papel").GetString());
        Assert.Equal("Montadora Horizonte S.A.", usuario.GetProperty("organizacao").GetString());
        Assert.Equal("emp-horizonte", usuario.GetProperty("empresaId").GetString());
    }

    [Fact]
    public async Task Rota_protegida_sem_sessao_responde_401_em_ProblemDetails()
    {
        using var cliente = fabrica.NovoCliente();

        var resposta = await cliente.SessaoAsync();

        Esperado(HttpStatusCode.Unauthorized, resposta);
        Assert.Equal("application/problem+json", resposta.Content.Headers.ContentType?.MediaType);
        Assert.Equal("Entre para continuar.", await ClienteRotta.MensagemAsync(resposta));
    }

    [Fact]
    public async Task Com_sessao_rota_inexistente_responde_404_com_mensagem_em_portugues()
    {
        using var cliente = fabrica.NovoCliente();
        await cliente.EntrarAsync("marina@instituto.exemplo", Senha);

        var resposta = await cliente.Http.GetAsync("/api/nao-existe");

        Esperado(HttpStatusCode.NotFound, resposta);
        Assert.Equal("Não encontramos este item ou você não tem acesso a ele.", await ClienteRotta.MensagemAsync(resposta));
    }

    [Fact]
    public async Task Cabecalho_X_Usuario_nao_identifica_ninguem()
    {
        using var cliente = fabrica.NovoCliente();
        cliente.Http.DefaultRequestHeaders.Add("X-Usuario", "marina");

        var resposta = await cliente.SessaoAsync();

        Esperado(HttpStatusCode.Unauthorized, resposta);
    }

    [Fact]
    public async Task Login_sem_token_antiforgery_responde_400_e_nao_cria_sessao()
    {
        using var cliente = fabrica.NovoCliente();

        var resposta = await cliente.EntrarAsync("marina@instituto.exemplo", Senha, comToken: false);

        Esperado(HttpStatusCode.BadRequest, resposta);
        Assert.Equal("Sua sessão expirou. Recarregue a página e tente de novo.", await ClienteRotta.MensagemAsync(resposta));
        Assert.Null(Cookies.Linha(resposta, "rotta.sessao"));
        Esperado(HttpStatusCode.Unauthorized, await cliente.SessaoAsync());
    }

    [Fact]
    public async Task Logout_sem_token_antiforgery_responde_400_e_a_sessao_continua()
    {
        using var cliente = fabrica.NovoCliente();
        await cliente.EntrarAsync("julia@instituto.exemplo", Senha);

        var resposta = await cliente.SairAsync(comToken: false);

        Esperado(HttpStatusCode.BadRequest, resposta);
        Esperado(HttpStatusCode.OK, await cliente.SessaoAsync());
    }

    [Fact]
    public async Task Token_de_antes_do_login_nao_vale_depois_dele()
    {
        using var cliente = fabrica.NovoCliente();
        await cliente.BuscarTokenAsync();
        var tokenAnonimo = cliente.TokenXsrf;
        await cliente.EntrarAsync("julia@instituto.exemplo", Senha);

        var requisicao = new HttpRequestMessage(HttpMethod.Delete, "/api/sessao");
        requisicao.Headers.Add("X-XSRF-TOKEN", tokenAnonimo);
        var resposta = await cliente.Http.SendAsync(requisicao);

        Esperado(HttpStatusCode.BadRequest, resposta);
    }

    [Fact]
    public async Task Sair_encerra_a_sessao()
    {
        using var cliente = fabrica.NovoCliente();
        await cliente.EntrarAsync("otavio@empresa.exemplo", Senha);

        var resposta = await cliente.SairAsync();

        Esperado(HttpStatusCode.NoContent, resposta);
        Esperado(HttpStatusCode.Unauthorized, await cliente.SessaoAsync());
    }

    [Theory]
    [InlineData("marina@instituto.exemplo", "senha-errada")]
    [InlineData("ninguem@instituto.exemplo", Senha)]
    public async Task Senha_errada_e_email_inexistente_tem_a_mesma_resposta(string email, string senha)
    {
        using var cliente = fabrica.NovoCliente();

        var resposta = await cliente.EntrarAsync(email, senha);

        Esperado(HttpStatusCode.Unauthorized, resposta);
        Assert.Equal("E-mail ou senha incorretos. Confira os dados e tente de novo.", await ClienteRotta.MensagemAsync(resposta));
        Assert.Null(Cookies.Linha(resposta, "rotta.sessao"));
    }

    [Fact]
    public async Task Login_sem_email_ou_senha_responde_422()
    {
        using var cliente = fabrica.NovoCliente();

        var resposta = await cliente.EntrarAsync("", "");

        Esperado(HttpStatusCode.UnprocessableEntity, resposta);
    }

    [Fact]
    public async Task Senhas_ficam_so_como_hash_do_Identity()
    {
        await using var escopo = fabrica.Services.CreateAsyncScope();
        var db = escopo.ServiceProvider.GetRequiredService<RottaDbContext>();

        var hashes = await db.Users.Select(c => c.PasswordHash).ToListAsync();

        Assert.Equal(6, hashes.Count);
        Assert.All(hashes, h =>
        {
            Assert.NotNull(h);
            Assert.DoesNotContain(Senha, h);
            Assert.StartsWith("AQAAAA", h); // formato v3 do PasswordHasher (PBKDF2)
        });
    }
}

/// <summary>Limite de tentativas no login (#53).</summary>
public class LimiteDeLoginTests(FabricaComLimiteBaixo fabrica) : IClassFixture<FabricaComLimiteBaixo>
{
    [Fact]
    public async Task Depois_de_muitas_tentativas_erradas_o_login_responde_429()
    {
        using var cliente = fabrica.NovoCliente();

        for (var i = 0; i < FabricaComLimiteBaixo.Limite; i++)
            Esperado(HttpStatusCode.Unauthorized, await cliente.EntrarAsync("marina@instituto.exemplo", $"errada-{i}"));

        var resposta = await cliente.EntrarAsync("marina@instituto.exemplo", FabricaComBanco.SenhaDemo);

        Esperado(HttpStatusCode.TooManyRequests, resposta);
        Assert.Equal("Muitas tentativas. Espere alguns minutos e tente de novo.", await ClienteRotta.MensagemAsync(resposta));
        Assert.True(resposta.Headers.Contains("Retry-After"));
        Assert.Null(Cookies.Linha(resposta, "rotta.sessao"));
    }
}
