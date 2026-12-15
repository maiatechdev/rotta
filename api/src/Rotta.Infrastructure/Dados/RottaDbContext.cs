using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Rotta.Application.Abstracoes;
using Rotta.Domain.Auditoria;
using Rotta.Domain.Comum;
using Rotta.Domain.Organizacoes;
using Rotta.Domain.Projetos;
using Rotta.Infrastructure.Auditoria;
using Rotta.Infrastructure.Identidade;

namespace Rotta.Infrastructure.Dados;

/// <summary>
/// Banco da Rotta. Herda as tabelas de conta do ASP.NET Identity (sem papéis do Identity:
/// o papel vem do vínculo com a organização).
///
/// <para><b>Isolamento.</b> Filtros globais aplicam a visibilidade em toda consulta, num lugar só
/// (CLAUDE.md, seção 8). Nenhum endpoint escreve <c>Where</c> de permissão à mão:</para>
/// <list type="bullet">
/// <item>GestorPMO vê os projetos do seu instituto;</item>
/// <item>Pesquisador vê os projetos do seu instituto em que tem participação;</item>
/// <item>RepresentanteEmpresa vê os projetos da sua empresa;</item>
/// <item>sem usuário, nenhum projeto (e nada que dependa dele) é visível.</item>
/// </list>
/// Marcos, entregas, evidências, comentários, decisões e histórico herdam a
/// visibilidade do projeto. Quem não enxerga recebe "não encontrado" (404), nunca 403.
/// Consultas internas que precisam ver tudo usam <c>IgnoreQueryFilters()</c> de propósito.
/// </summary>
public class RottaDbContext(DbContextOptions<RottaDbContext> opcoes, IContextoUsuario contexto, IRelogio relogio)
    : IdentityUserContext<ContaUsuario>(opcoes), IDataProtectionKeyContext
{
    public DbSet<Organizacao> Organizacoes => Set<Organizacao>();
    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Vinculo> Vinculos => Set<Vinculo>();
    public DbSet<Convite> Convites => Set<Convite>();
    public DbSet<Projeto> Projetos => Set<Projeto>();
    public DbSet<Participacao> Participacoes => Set<Participacao>();
    public DbSet<Marco> Marcos => Set<Marco>();
    public DbSet<Entrega> Entregas => Set<Entrega>();
    public DbSet<Evidencia> Evidencias => Set<Evidencia>();
    public DbSet<Comentario> Comentarios => Set<Comentario>();
    public DbSet<Decisao> Decisoes => Set<Decisao>();
    public DbSet<EventoAuditoria> EventosAuditoria => Set<EventoAuditoria>();

    /// <summary>
    /// Chaves do Data Protection, que cifram o cookie de sessão e o token antiforgery. No banco, e não
    /// na memória do contêiner, as sessões sobrevivem quando a API reinicia (#90).
    /// </summary>
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    // Lidos a cada consulta (o EF parametriza membros do contexto nos filtros).
    private string? UsuarioAtual => contexto.Autenticado ? contexto.UsuarioId : null;
    private string? OrganizacaoAtual => contexto.Autenticado ? contexto.OrganizacaoId : null;
    private bool ComoGestor => contexto.Autenticado && contexto.Papel == Papel.GestorPMO;
    private bool ComoPesquisador => contexto.Autenticado && contexto.Papel == Papel.Pesquisador;
    private bool ComoEmpresa => contexto.Autenticado && contexto.Papel == Papel.RepresentanteEmpresa;

    /// <summary>
    /// Outra pessoa mudou o mesmo registro entre a leitura e a gravação (por exemplo, duas
    /// decisões na mesma entrega ao mesmo tempo): a segunda vira 409, sem gravar nada.
    /// </summary>
    private const string MensagemConcorrencia = "Outra pessoa mudou esta entrega agora há pouco. Atualize a página para ver o estado atual.";

    /// <summary>
    /// Grava a ação e o evento de auditoria dela juntos: o SaveChanges é uma transação só.
    /// </summary>
    public override async Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        AuditoriaAutomatica.GarantirSomenteInsercao(this);
        await AuditoriaAutomatica.RegistrarAsync(this, UsuarioAtual, relogio.Agora, cancellationToken);
        try
        {
            return await base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new RegraVioladaException(MensagemConcorrencia);
        }
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        AuditoriaAutomatica.GarantirSomenteInsercao(this);
        AuditoriaAutomatica.RegistrarAsync(this, UsuarioAtual, relogio.Agora, CancellationToken.None).GetAwaiter().GetResult();
        try
        {
            return base.SaveChanges(acceptAllChangesOnSuccess);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new RegraVioladaException(MensagemConcorrencia);
        }
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(RottaDbContext).Assembly);
        AplicarFiltrosDeVisibilidade(modelBuilder);
    }

    private void AplicarFiltrosDeVisibilidade(ModelBuilder m)
    {
        m.Entity<Projeto>().HasQueryFilter(p =>
            (ComoGestor && p.InstitutoId == OrganizacaoAtual)
            || (ComoPesquisador && p.InstitutoId == OrganizacaoAtual
                && p.Participacoes.Any(x => x.UsuarioId == UsuarioAtual))
            || (ComoEmpresa && p.EmpresaId == OrganizacaoAtual));

        // Tudo o que pertence a um projeto herda a visibilidade dele: o filtro de Projeto
        // é aplicado também dentro destas subconsultas.
        // Participacao fica sem filtro próprio: o filtro de Projeto depende dela, e filtrá-la
        // pelo projeto criaria um ciclo. Ela guarda só pares de ids e é lida pelo projeto
        // (Include), nunca listada sozinha por endpoint.
        m.Entity<Marco>().HasQueryFilter(x => Projetos.Any(p => p.Id == x.ProjetoId));
        m.Entity<Entrega>().HasQueryFilter(x => Projetos.Any(p => p.Id == x.ProjetoId));
        m.Entity<Evidencia>().HasQueryFilter(x => Entregas.Any(e => e.Id == x.EntregaId));
        m.Entity<Comentario>().HasQueryFilter(x => Entregas.Any(e => e.Id == x.EntregaId));
        m.Entity<Decisao>().HasQueryFilter(x => Entregas.Any(e => e.Id == x.EntregaId));

        // Histórico: de projeto visível; sem projeto, só a gestão do próprio instituto.
        m.Entity<EventoAuditoria>().HasQueryFilter(x =>
            x.ProjetoId != null
                ? Projetos.Any(p => p.Id == x.ProjetoId)
                : ComoGestor && x.InstitutoId == OrganizacaoAtual);

        // Convites: só a gestão do instituto que convidou.
        m.Entity<Convite>().HasQueryFilter(x => ComoGestor && x.InstitutoId == OrganizacaoAtual);
    }
}
