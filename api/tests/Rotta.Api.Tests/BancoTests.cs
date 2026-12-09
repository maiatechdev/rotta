using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Npgsql;
using Rotta.Api.Tests.Infra;
using Rotta.Domain.Comum;
using Rotta.Infrastructure.Dados;
using Rotta.Infrastructure.Dados.Seed;

namespace Rotta.Api.Tests;

/// <summary>Migrations e seed contra um PostgreSQL real (Testcontainers).</summary>
public class BancoTests(FabricaComBanco fabrica) : IClassFixture<FabricaComBanco>
{
    private RottaDbContext NovoContexto() =>
        fabrica.Services.CreateScope().ServiceProvider.GetRequiredService<RottaDbContext>();

    [Fact]
    public async Task Banco_criado_do_zero_tem_todas_as_migrations_aplicadas()
    {
        await using var db = NovoContexto();

        Assert.Empty(await db.Database.GetPendingMigrationsAsync());
    }

    [Fact]
    public async Task Seed_reproduz_os_4_projetos_com_4_marcos_e_8_entregas_cada()
    {
        await using var db = NovoContexto();

        var projetos = await db.Projetos.IgnoreQueryFilters().Include(p => p.Marcos).OrderBy(p => p.Id).ToListAsync();
        Assert.Equal(["baterias", "composito", "corrosao", "soldas"], projetos.Select(p => p.Id));
        Assert.All(projetos, p => Assert.Equal(4, p.Marcos.Count));
        Assert.All(projetos, p => Assert.Equal(SeedDemonstracao.InstitutoId, p.InstitutoId));

        var entregasPorProjeto = await db.Entregas.IgnoreQueryFilters().GroupBy(e => e.ProjetoId).Select(g => g.Count()).ToListAsync();
        Assert.All(entregasPorProjeto, total => Assert.Equal(8, total));
    }

    [Fact]
    public async Task Entregas_do_projeto_principal_estao_nos_estados_do_prototipo()
    {
        await using var db = NovoContexto();

        var estados = await db.Entregas.IgnoreQueryFilters().Where(e => e.ProjetoId == "baterias")
            .OrderBy(e => e.Id).Select(e => e.Estado).ToListAsync();

        Assert.Equal(
        [
            EstadoEntrega.Aprovada, EstadoEntrega.AguardandoAprovacao, EstadoEntrega.Devolvida, EstadoEntrega.EmExecucao,
            EstadoEntrega.EmExecucao, EstadoEntrega.Planejada, EstadoEntrega.Planejada, EstadoEntrega.Planejada,
        ], estados);
    }

    [Fact]
    public async Task Hoje_da_demo_tem_uma_entrega_atrasada_no_projeto_principal()
    {
        await using var db = NovoContexto();
        var hojeDemo = new DateOnly(2026, 12, 1);

        var entregas = await db.Entregas.IgnoreQueryFilters().Where(e => e.ProjetoId == "baterias").ToListAsync();

        Assert.Equal(["bat-e4"], entregas.Where(e => e.EstaAtrasada(hojeDemo)).Select(e => e.Id));
    }

    [Fact]
    public async Task Aprovacoes_e_devolucao_vem_com_quem_decidiu()
    {
        await using var db = NovoContexto();

        var bat1 = await db.Entregas.IgnoreQueryFilters().Include(e => e.Decisoes).SingleAsync(e => e.Id == "bat-e1");
        var bat3 = await db.Entregas.IgnoreQueryFilters().Include(e => e.Decisoes).SingleAsync(e => e.Id == "bat-e3");
        var cor1 = await db.Entregas.IgnoreQueryFilters().Include(e => e.Decisoes).SingleAsync(e => e.Id == "cor-e1");

        Assert.Equal("carlos", bat1.DecisaoVigente?.PorId);
        Assert.Equal(new DateOnly(2026, 11, 19), DateOnly.FromDateTime(bat1.DecisaoVigente!.Em.UtcDateTime));
        Assert.Equal("helena", cor1.DecisaoVigente?.PorId);
        Assert.Equal(TipoDecisao.Devolvida, bat3.DecisaoVigente?.Tipo);
        Assert.StartsWith("Faltou o diagrama de aterramento", bat3.DecisaoVigente?.Motivo);
    }

    [Fact]
    public async Task Toda_entrega_aprovada_tem_evidencia()
    {
        await using var db = NovoContexto();

        var semProva = await db.Entregas.IgnoreQueryFilters().Where(e => e.Estado == EstadoEntrega.Aprovada && !e.Evidencias.Any()).CountAsync();

        Assert.Equal(0, semProva);
        Assert.Equal(13, await db.Evidencias.IgnoreQueryFilters().CountAsync());
    }

    [Fact]
    public async Task Pessoas_tem_vinculo_com_a_organizacao_e_o_papel_do_prototipo()
    {
        await using var db = NovoContexto();

        var vinculos = await db.Vinculos.ToDictionaryAsync(v => v.UsuarioId, v => (v.OrganizacaoId, v.Papel));

        Assert.Equal((SeedDemonstracao.InstitutoId, Papel.GestorPMO), vinculos["marina"]);
        Assert.Equal((SeedDemonstracao.InstitutoId, Papel.Pesquisador), vinculos["rafael"]);
        Assert.Equal(("emp-horizonte", Papel.RepresentanteEmpresa), vinculos["carlos"]);
        Assert.Equal(("emp-mare", Papel.RepresentanteEmpresa), vinculos["helena"]);
    }

    [Fact]
    public async Task Seed_nao_duplica_quando_roda_de_novo()
    {
        await using var db = NovoContexto();

        Assert.False(await SeedDemonstracao.AplicarAsync(db));
        Assert.Equal(32, await db.Entregas.IgnoreQueryFilters().CountAsync());
    }

    [Theory]
    [InlineData("UPDATE entregas SET estado = 'Atrasada' WHERE id = 'bat-e4'", "ck_entregas_estado")]
    [InlineData("UPDATE projetos SET financiador = 'FINEP' WHERE id = 'baterias'", "ck_projetos_financiador")]
    [InlineData("INSERT INTO decisoes (id, entrega_id, tipo, por_id, motivo, em) VALUES ('x', 'bat-e2', 'Devolvida', 'carlos', '  ', now())", "ck_decisoes_motivo")]
    public async Task Banco_recusa_valor_fora_das_regras(string sql, string restricao)
    {
        await using var conexao = new NpgsqlConnection(fabrica.ConnectionString);
        await conexao.OpenAsync();
        await using var comando = new NpgsqlCommand(sql, conexao);

        var erro = await Assert.ThrowsAsync<PostgresException>(() => comando.ExecuteNonQueryAsync());
        Assert.Equal(restricao, erro.ConstraintName);
    }
}

public class PermissaoDoSeedTests
{
    private sealed class Ambiente(string nome) : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = nome;
        public string ApplicationName { get; set; } = "Rotta.Api";
        public string ContentRootPath { get; set; } = "";
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }

    private static IConfiguration Config(string? valor) =>
        new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["Banco:SeedDemonstracao"] = valor }).Build();

    [Theory]
    [InlineData("Development", "true", true)]
    [InlineData("Demonstracao", "true", true)]
    [InlineData("Development", "false", false)]
    [InlineData("Development", null, false)]
    [InlineData("Production", "true", false)]
    [InlineData("Staging", "true", false)]
    public void Seed_so_roda_em_desenvolvimento_e_demonstracao(string ambiente, string? chave, bool permitido) =>
        Assert.Equal(permitido, PreparacaoBanco.SeedPermitido(new Ambiente(ambiente), Config(chave)));
}
