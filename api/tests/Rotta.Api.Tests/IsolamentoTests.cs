using Microsoft.EntityFrameworkCore;
using Rotta.Api.Tests.Infra;
using Rotta.Application.Abstracoes;
using Rotta.Domain.Auditoria;
using Rotta.Domain.Comum;
using Rotta.Domain.Organizacoes;
using Rotta.Domain.Projetos;
using Rotta.Infrastructure.Dados;

namespace Rotta.Api.Tests;

/// <summary>
/// Isolamento (#54), a regra mais importante do produto: uma organização nunca enxerga o
/// projeto de outra. Roda contra PostgreSQL real, com os filtros globais do EF Core.
/// Além do seed, cria um segundo instituto ("ict-dois") com projeto, gestor e representante próprios.
/// </summary>
public class IsolamentoTests : IClassFixture<IsolamentoTests.Fabrica>
{
    public sealed class Fabrica : FabricaComBanco, IAsyncLifetime
    {
        public new async Task InitializeAsync()
        {
            await base.InitializeAsync();
            await using var db = Contexto(new ContextoSemUsuario());
            await CriarSegundoInstitutoAsync(db);
        }

        public RottaDbContext Contexto(IContextoUsuario contexto) =>
            new(new DbContextOptionsBuilder<RottaDbContext>()
                    .UseNpgsql(ConnectionString)
                    .UseSnakeCaseNamingConvention()
                    .Options,
                contexto);
    }

    private sealed record Como(string? UsuarioId, string? OrganizacaoId, Papel? Papel) : IContextoUsuario;

    private static readonly Como Marina = new("marina", "ict-exemplo", Papel.GestorPMO);
    private static readonly Como Rafael = new("rafael", "ict-exemplo", Papel.Pesquisador);
    private static readonly Como Julia = new("julia", "ict-exemplo", Papel.Pesquisador);
    private static readonly Como Carlos = new("carlos", "emp-horizonte", Papel.RepresentanteEmpresa);
    private static readonly Como Helena = new("helena", "emp-mare", Papel.RepresentanteEmpresa);
    private static readonly Como Otavio = new("otavio", "emp-vale", Papel.RepresentanteEmpresa);
    private static readonly Como GestorDois = new("gestor-dois", "ict-dois", Papel.GestorPMO);
    private static readonly Como RepresentanteDois = new("rep-dois", "emp-dois", Papel.RepresentanteEmpresa);
    private static readonly Como Ninguem = new(null, null, null);

    private readonly Fabrica _fabrica;

    public IsolamentoTests(Fabrica fabrica) => _fabrica = fabrica;

    public static TheoryData<string, string[]> QuemVeOQue => new()
    {
        { nameof(Marina), ["baterias", "composito", "corrosao", "soldas"] },
        { nameof(Rafael), ["baterias", "soldas"] },
        { nameof(Julia), ["baterias", "composito", "corrosao"] },
        { nameof(Carlos), ["baterias", "composito"] },
        { nameof(Helena), ["corrosao"] },
        { nameof(Otavio), ["soldas"] },
        { nameof(GestorDois), ["proj-dois"] },
        { nameof(RepresentanteDois), ["proj-dois"] },
        { nameof(Ninguem), [] },
    };

    private static Como Pessoa(string nome) => nome switch
    {
        nameof(Marina) => Marina,
        nameof(Rafael) => Rafael,
        nameof(Julia) => Julia,
        nameof(Carlos) => Carlos,
        nameof(Helena) => Helena,
        nameof(Otavio) => Otavio,
        nameof(GestorDois) => GestorDois,
        nameof(RepresentanteDois) => RepresentanteDois,
        _ => Ninguem,
    };

    [Theory]
    [MemberData(nameof(QuemVeOQue))]
    public async Task Cada_papel_lista_so_os_projetos_que_pode_ver(string pessoa, string[] esperados)
    {
        await using var db = _fabrica.Contexto(Pessoa(pessoa));

        var visiveis = await db.Projetos.OrderBy(p => p.Id).Select(p => p.Id).ToListAsync();

        Assert.Equal(esperados, visiveis);
    }

    // ── Representante da empresa B diante do projeto da empresa A ─────────────────────────

    [Fact]
    public async Task Representante_de_outra_empresa_nao_abre_o_projeto_nem_nada_dentro_dele()
    {
        // Helena (Maré Alta) diante do projeto "baterias" (Montadora Horizonte).
        await using var db = _fabrica.Contexto(Helena);
        await AssertNadaDoProjetoBateriasAsync(db);
    }

    [Fact]
    public async Task Representante_de_outra_empresa_nao_ve_a_evidencia_que_daria_acesso_ao_arquivo()
    {
        // O download (#57) só acha o arquivo pela evidência; sem a evidência visível, é 404.
        await using var db = _fabrica.Contexto(Helena);

        Assert.Null(await db.Evidencias.FirstOrDefaultAsync(e => e.Id == "ev1"));
        Assert.Null(await db.Evidencias.Where(e => e.Id == "ev3").Select(e => e.ChaveArmazenamento).FirstOrDefaultAsync());
        Assert.Equal(0, await db.Evidencias.CountAsync(e => e.EntregaId.StartsWith("bat-")));
    }

    [Fact]
    public async Task Representante_da_empresa_certa_ve_o_projeto_e_as_evidencias()
    {
        await using var db = _fabrica.Contexto(Carlos);

        Assert.NotNull(await db.Projetos.FirstOrDefaultAsync(p => p.Id == "baterias"));
        Assert.NotNull(await db.Evidencias.FirstOrDefaultAsync(e => e.Id == "ev1"));
        Assert.NotNull(await db.Entregas.Include(e => e.Evidencias).FirstOrDefaultAsync(e => e.Id == "bat-e2"));
    }

    [Fact]
    public async Task Representante_nao_ve_projeto_de_outro_instituto_com_outra_empresa()
    {
        await using var db = _fabrica.Contexto(Carlos);

        Assert.Null(await db.Projetos.FirstOrDefaultAsync(p => p.Id == "proj-dois"));
        Assert.Null(await db.Entregas.FirstOrDefaultAsync(e => e.Id == "dois-e1"));
    }

    // ── Pesquisador fora do projeto ───────────────────────────────────────────────────────

    [Fact]
    public async Task Pesquisador_fora_do_projeto_nao_lista_nem_abre()
    {
        // Rafael não participa de "corrosao".
        await using var db = _fabrica.Contexto(Rafael);

        Assert.DoesNotContain("corrosao", await db.Projetos.Select(p => p.Id).ToListAsync());
        Assert.Null(await db.Projetos.FirstOrDefaultAsync(p => p.Id == "corrosao"));
        Assert.Null(await db.Entregas.FirstOrDefaultAsync(e => e.Id == "cor-e1"));
        Assert.Null(await db.Evidencias.FirstOrDefaultAsync(e => e.Id == "ev5"));
        Assert.Null(await db.Marcos.FirstOrDefaultAsync(m => m.Id == "cor-m1"));
        Assert.Null(await db.EventosAuditoria.FirstOrDefaultAsync(h => h.Id == "h6"));
    }

    [Fact]
    public async Task Pesquisador_do_mesmo_instituto_nao_ganha_acesso_so_por_ser_do_instituto()
    {
        // Júlia é do mesmo instituto, mas não participa de "soldas".
        await using var db = _fabrica.Contexto(Julia);

        Assert.Null(await db.Projetos.FirstOrDefaultAsync(p => p.Id == "soldas"));
        Assert.Equal(0, await db.Entregas.CountAsync(e => e.ProjetoId == "soldas"));
    }

    // ── Gestor de outro instituto ─────────────────────────────────────────────────────────

    [Fact]
    public async Task Gestor_de_outro_instituto_nao_lista_nem_abre()
    {
        await using var db = _fabrica.Contexto(GestorDois);
        await AssertNadaDoProjetoBateriasAsync(db);
    }

    [Fact]
    public async Task Gestora_do_instituto_exemplo_nao_ve_o_projeto_do_outro_instituto()
    {
        await using var db = _fabrica.Contexto(Marina);

        Assert.Null(await db.Projetos.FirstOrDefaultAsync(p => p.Id == "proj-dois"));
        Assert.Null(await db.Entregas.FirstOrDefaultAsync(e => e.Id == "dois-e1"));
    }

    [Fact]
    public async Task Convites_e_historico_sem_projeto_ficam_so_com_a_gestao_do_proprio_instituto()
    {
        await using (var marina = _fabrica.Contexto(Marina))
        {
            Assert.Equal(["conv-exemplo"], await marina.Convites.Select(c => c.Id).ToListAsync());
            Assert.Contains("aud-exemplo", await marina.EventosAuditoria.Select(e => e.Id).ToListAsync());
            Assert.DoesNotContain("aud-dois", await marina.EventosAuditoria.Select(e => e.Id).ToListAsync());
        }
        await using (var gestorDois = _fabrica.Contexto(GestorDois))
        {
            Assert.Equal(["conv-dois"], await gestorDois.Convites.Select(c => c.Id).ToListAsync());
        }
        await using (var rafael = _fabrica.Contexto(Rafael))
        {
            Assert.Empty(await rafael.Convites.ToListAsync());
            Assert.DoesNotContain("aud-exemplo", await rafael.EventosAuditoria.Select(e => e.Id).ToListAsync());
        }
    }

    // ── Sem sessão ────────────────────────────────────────────────────────────────────────

    [Fact]
    public async Task Sem_usuario_nada_e_visivel()
    {
        await using var db = _fabrica.Contexto(Ninguem);

        Assert.Equal(0, await db.Projetos.CountAsync());
        Assert.Equal(0, await db.Entregas.CountAsync());
        Assert.Equal(0, await db.Evidencias.CountAsync());
        Assert.Equal(0, await db.EventosAuditoria.CountAsync());
        Assert.Equal(0, await db.Convites.CountAsync());
    }

    [Fact]
    public async Task Contexto_incompleto_conta_como_sem_usuario()
    {
        // Um papel sem organização (ou o contrário) nunca abre nada.
        await using var semOrganizacao = _fabrica.Contexto(new Como("marina", null, Papel.GestorPMO));
        await using var semPapel = _fabrica.Contexto(new Como("marina", "ict-exemplo", null));

        Assert.Equal(0, await semOrganizacao.Projetos.CountAsync());
        Assert.Equal(0, await semPapel.Projetos.CountAsync());
    }

    [Fact]
    public async Task Papel_de_gestor_numa_empresa_nao_ve_projetos()
    {
        // Gestão vale no instituto (o tenant), não na empresa parceira.
        await using var db = _fabrica.Contexto(new Como("carlos", "emp-horizonte", Papel.GestorPMO));

        Assert.Equal(0, await db.Projetos.CountAsync());
    }

    private static async Task AssertNadaDoProjetoBateriasAsync(RottaDbContext db)
    {
        Assert.DoesNotContain("baterias", await db.Projetos.Select(p => p.Id).ToListAsync());
        Assert.Null(await db.Projetos.FirstOrDefaultAsync(p => p.Id == "baterias"));
        Assert.Null(await db.Marcos.FirstOrDefaultAsync(m => m.Id == "bat-m1"));
        Assert.Null(await db.Entregas.FirstOrDefaultAsync(e => e.Id == "bat-e1"));
        Assert.Null(await db.Evidencias.FirstOrDefaultAsync(e => e.Id == "ev1"));
        Assert.Null(await db.Comentarios.FirstOrDefaultAsync(c => c.Id == "c1"));
        Assert.Equal(0, await db.Decisoes.CountAsync(d => d.EntregaId.StartsWith("bat-")));
        Assert.Null(await db.EventosAuditoria.FirstOrDefaultAsync(h => h.Id == "h1"));
    }

    /// <summary>Segundo instituto, com empresa, gestor, representante, projeto, convite e histórico próprios.</summary>
    private static async Task CriarSegundoInstitutoAsync(RottaDbContext db)
    {
        if (await db.Organizacoes.AnyAsync(o => o.Id == "ict-dois")) return;

        var ict = new Organizacao("ict-dois", "Instituto Dois de Pesquisa", TipoOrganizacao.Instituto);
        var empresa = new Organizacao("emp-dois", "Indústria Dois Ltda.", TipoOrganizacao.Empresa);
        db.Organizacoes.AddRange(ict, empresa);

        var gestor = new Usuario("gestor-dois", "Gestor Dois", "gestor@dois.exemplo");
        gestor.Vincular(ict, Papel.GestorPMO, "Gestor do PMO");
        var rep = new Usuario("rep-dois", "Representante Dois", "rep@dois.exemplo");
        rep.Vincular(empresa, Papel.RepresentanteEmpresa, "Engenheiro");
        db.Usuarios.AddRange(gestor, rep);

        var projeto = new Projeto("proj-dois", ict.Id, empresa.Id, "Projeto do outro instituto", Financiador.Generico,
            StatusProjeto.EmExecucao, new DateOnly(2026, 6, 1), new DateOnly(2027, 6, 1), 2, 4, new DateOnly(2027, 1, 31));
        projeto.AdicionarParticipante(gestor.Id);
        var marco = projeto.AdicionarMarco("dois-m1", "Primeiro marco", new DateOnly(2026, 12, 31));
        db.Projetos.Add(projeto);
        db.Entregas.Add(new Entrega("dois-e1", projeto.Id, marco.Id, "Entrega do outro instituto", "", gestor.Id, new DateOnly(2026, 12, 20)));

        var agora = new DateTimeOffset(2026, 12, 1, 15, 0, 0, TimeSpan.Zero);
        db.Convites.Add(new Convite("conv-exemplo", "ict-exemplo", "nova@instituto.exemplo", Papel.Pesquisador, null, "marina", agora));
        db.Convites.Add(new Convite("conv-dois", ict.Id, "novo@dois.exemplo", Papel.Pesquisador, null, gestor.Id, agora));
        db.EventosAuditoria.Add(new EventoAuditoria("aud-exemplo", "ict-exemplo", null, null, "marina", "convite.enviado", "Marina convidou nova@instituto.exemplo", agora));
        db.EventosAuditoria.Add(new EventoAuditoria("aud-dois", ict.Id, null, null, gestor.Id, "convite.enviado", "Gestor Dois convidou novo@dois.exemplo", agora));

        await db.SaveChangesAsync();
    }
}
