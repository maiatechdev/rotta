using Microsoft.EntityFrameworkCore;
using Rotta.Application.Abstracoes;
using Rotta.Application.Comum;
using Rotta.Application.Leitura;
using Rotta.Domain.Comum;
using Rotta.Domain.Projetos;
using Rotta.Infrastructure.Dados;

namespace Rotta.Infrastructure.Consultas;

/// <summary>
/// Leituras das telas, com as mesmas regras do protótipo (src/mocks/banco.ts), agora no servidor.
/// Nenhum filtro de permissão escrito à mão: o que não é visível já não vem do banco.
/// </summary>
public sealed class Consultas(RottaDbContext db, IContextoUsuario contexto, IRelogio relogio) : IConsultas
{
    private DateOnly Hoje => relogio.Hoje;

    public async Task<VisaoGeralDto> VisaoGeralAsync(CancellationToken ct)
    {
        if (contexto.Papel != Papel.GestorPMO) throw new SemPermissaoException();

        var projetos = await ProjetosVisiveisAsync(ct);
        var entregas = await EntregasAsync(projetos.Select(p => p.Id), ct);
        var nomes = projetos.ToDictionary(p => p.Id, p => p.Nome);
        EntregaComProjetoDto ComProjeto(Entrega e) => new(Mapeamento.Entrega(e), nomes[e.ProjetoId]);

        var proxima = projetos
            .Where(p => p.Status != StatusProjeto.Concluido)
            .OrderBy(p => p.ProximaPrestacaoContas).ThenBy(p => p.Id)
            .FirstOrDefault();
        ProximaPrestacaoDto? prestacao = null;
        if (proxima is not null)
        {
            var doPeriodo = entregas.Where(e => e.ProjetoId == proxima.Id && e.EntraNoPeriodo(proxima.ProximaPrestacaoContas)).ToList();
            prestacao = new ProximaPrestacaoDto(proxima.Id, proxima.Nome, Rotulos.Financiador[proxima.Financiador],
                Mapeamento.Iso(proxima.ProximaPrestacaoContas), doPeriodo.Count(e => e.Estado == EstadoEntrega.Aprovada), doPeriodo.Count);
        }

        var ids = projetos.Select(p => p.Id).ToList();
        var atividade = await db.EventosAuditoria.AsNoTracking()
            .Where(h => h.ProjetoId != null && ids.Contains(h.ProjetoId))
            .OrderByDescending(h => h.Em).ThenByDescending(h => h.Id)
            .Take(8)
            .ToListAsync(ct);

        return new VisaoGeralDto(
            projetos.Count(p => p.Status is not (StatusProjeto.Concluido or StatusProjeto.Planejado)),
            entregas.Count(e => e.AguardaDecisao),
            entregas.Count(e => e.EstaAtrasada(Hoje)),
            prestacao,
            entregas.Where(e => e.EstaAtrasada(Hoje)).OrderBy(e => e.Prazo).ThenBy(e => e.Id).Select(ComProjeto).ToList(),
            entregas.Where(e => e.AguardaDecisao).OrderBy(e => e.Prazo).ThenBy(e => e.Id).Select(ComProjeto).ToList(),
            entregas.Where(e => e.Estado != EstadoEntrega.Aprovada && !e.EstaAtrasada(Hoje))
                .OrderBy(e => e.Prazo).ThenBy(e => e.Id).Take(5).Select(ComProjeto).ToList(),
            atividade.Select(Mapeamento.Evento).ToList());
    }

    public async Task<IReadOnlyList<ProjetoResumoDto>> ProjetosAsync(Financiador? financiador, StatusProjeto? status, CancellationToken ct)
    {
        var projetos = (await ProjetosVisiveisAsync(ct))
            .Where(p => (financiador is null || p.Financiador == financiador) && (status is null || p.Status == status))
            .ToList();
        var entregas = await EntregasAsync(projetos.Select(p => p.Id), ct);
        var empresas = await NomesDasEmpresasAsync(projetos, ct);
        return projetos.Select(p => Resumir(p, entregas.Where(e => e.ProjetoId == p.Id).ToList(), empresas)).ToList();
    }

    public async Task<ProjetoDetalheDto?> ProjetoAsync(string id, CancellationToken ct)
    {
        var projeto = await db.Projetos.AsNoTracking()
            .Include(p => p.Marcos)
            .Include(p => p.Participacoes)
            .AsSplitQuery()
            .FirstOrDefaultAsync(p => p.Id == id, ct);
        if (projeto is null) return null;

        var entregas = await EntregasAsync([projeto.Id], ct);
        var empresas = await NomesDasEmpresasAsync([projeto], ct);

        var marcos = projeto.Marcos.OrderBy(m => m.Ordem).Select(m =>
        {
            var doMarco = entregas.Where(e => e.MarcoId == m.Id).OrderBy(e => e.Prazo).ThenBy(e => e.Id).ToList();
            return new MarcoDetalheDto(m.Id, m.ProjetoId, m.Ordem, m.Titulo, Mapeamento.Iso(m.Prazo),
                Rotulos.EstadoMarco[Marco.EstadoDe(doMarco.Select(e => e.Estado))],
                doMarco.Select(Mapeamento.Entrega).ToList());
        }).ToList();

        var idsParticipantes = projeto.Participacoes.Select(p => p.UsuarioId).ToList();
        var participantes = (await db.Usuarios.AsNoTracking()
                .Include(u => u.Vinculos).ThenInclude(v => v.Organizacao)
                .Where(u => idsParticipantes.Contains(u.Id))
                .ToListAsync(ct))
            .Select(u => (Usuario: u, Vinculo: Mapeamento.VinculoPrincipal(u.Vinculos)))
            .Where(x => x.Vinculo is not null)
            .OrderBy(x => x.Vinculo!.Papel).ThenBy(x => x.Usuario.Nome)
            .Select(x => Mapeamento.Pessoa(x.Usuario, x.Vinculo!))
            .ToList();

        var historico = await db.EventosAuditoria.AsNoTracking()
            .Where(h => h.ProjetoId == projeto.Id)
            .OrderByDescending(h => h.Em).ThenByDescending(h => h.Id)
            .ToListAsync(ct);

        return new ProjetoDetalheDto(Resumir(projeto, entregas, empresas), marcos, participantes, historico.Select(Mapeamento.Evento).ToList());
    }

    public async Task<RelatorioDto?> RelatorioAsync(string projetoId, CancellationToken ct)
    {
        var projeto = await db.Projetos.AsNoTracking()
            .Include(p => p.Marcos)
            .Include(p => p.Participacoes)
            .AsSplitQuery()
            .FirstOrDefaultAsync(p => p.Id == projetoId, ct);
        if (projeto is null) return null;

        var entregas = await EntregasAsync([projeto.Id], ct);
        var empresas = await NomesDasEmpresasAsync([projeto], ct);
        var periodo = PeriodoRelatorio.De(projeto);

        var marcos = new List<MarcoDetalheDto>();
        var proximos = new List<EntregaFuturaDto>();
        var concluidos = 0;
        foreach (var m in projeto.Marcos.OrderBy(m => m.Ordem))
        {
            var doMarco = entregas.Where(e => e.MarcoId == m.Id).OrderBy(e => e.Prazo).ThenBy(e => e.Id).ToList();
            var dentro = doMarco.Where(periodo.Inclui).ToList();
            proximos.AddRange(doMarco.Where(e => !periodo.Inclui(e)).Select(e => new EntregaFuturaDto(e.Id, m.Ordem, e.Titulo, Mapeamento.Iso(e.Prazo))));
            if (dentro.Count == 0) continue;
            // O selo do marco olha todas as entregas dele; o resumo conta só o que entra no período.
            marcos.Add(new MarcoDetalheDto(m.Id, m.ProjetoId, m.Ordem, m.Titulo, Mapeamento.Iso(m.Prazo),
                Rotulos.EstadoMarco[Marco.EstadoDe(doMarco.Select(e => e.Estado))],
                dentro.Select(Mapeamento.Entrega).ToList()));
            if (Marco.EstadoDe(dentro.Select(e => e.Estado)) == EstadoMarco.Concluido) concluidos++;
        }

        var doPeriodo = entregas.Where(periodo.Inclui).ToList();
        bool AprovadaAposOPrazo(Entrega e) =>
            e.Estado == EstadoEntrega.Aprovada && e.DecisaoVigente is { } d && string.CompareOrdinal(Mapeamento.Dia(d.Em), Mapeamento.Iso(e.Prazo)) > 0;
        var abertas = doPeriodo.Where(e => e.Estado != EstadoEntrega.Aprovada).ToList();

        return new RelatorioDto(
            Resumir(projeto, entregas, empresas),
            new PeriodoDto(Mapeamento.Iso(periodo.Inicio), Mapeamento.Iso(periodo.Fim)),
            Mapeamento.Iso(Hoje),
            new ResumoRelatorioDto(
                doPeriodo.Count(e => e.Estado == EstadoEntrega.Aprovada),
                doPeriodo.Count,
                doPeriodo.Sum(e => e.Evidencias.Count),
                concluidos,
                marcos.Count,
                doPeriodo.Count(e => e.EstaAtrasada(Hoje)),
                doPeriodo.Count(AprovadaAposOPrazo)),
            marcos,
            new PendenciasRelatorioDto(abertas.Count, abertas.Count(e => e.Evidencias.Count == 0)),
            proximos);
    }

    public async Task<EntregaDto?> EntregaAsync(string id, CancellationToken ct)
    {
        var entrega = await ComFilhos(db.Entregas.AsNoTracking()).FirstOrDefaultAsync(e => e.Id == id, ct);
        return entrega is null ? null : Mapeamento.Entrega(entrega);
    }

    public async Task<IReadOnlyList<EntregaPessoalDto>> MinhasEntregasAsync(CancellationToken ct)
    {
        var usuarioId = contexto.UsuarioId;
        // Para a empresa, "minhas" são as que esperam a decisão dela; para os outros, as abertas em que responde.
        var consulta = contexto.Papel == Papel.RepresentanteEmpresa
            ? db.Entregas.Where(e => e.Estado == EstadoEntrega.AguardandoAprovacao)
            : db.Entregas.Where(e => e.ResponsavelId == usuarioId && e.Estado != EstadoEntrega.Aprovada);

        var entregas = await consulta.Include(e => e.Decisoes).AsNoTracking().ToListAsync(ct);
        var ids = entregas.Select(e => e.ProjetoId).Distinct().ToList();
        var nomes = await db.Projetos.AsNoTracking().Where(p => ids.Contains(p.Id)).ToDictionaryAsync(p => p.Id, p => p.Nome, ct);

        int Urgencia(Entrega e) => e.EstaAtrasada(Hoje) ? 0 : e.Estado == EstadoEntrega.Devolvida ? 1 : 2;
        return entregas
            .OrderBy(Urgencia).ThenBy(e => e.Prazo).ThenBy(e => e.Id)
            .Select(e => new EntregaPessoalDto(e.Id, e.Titulo, e.ProjetoId, nomes[e.ProjetoId], Rotulos.EstadoEntrega[e.Estado], Mapeamento.Iso(e.Prazo),
                e.Estado == EstadoEntrega.Devolvida ? e.DecisaoVigente?.Motivo : null))
            .ToList();
    }

    private ProjetoResumoDto Resumir(Projeto p, IReadOnlyList<Entrega> entregas, IReadOnlyDictionary<string, string> empresas)
    {
        var marcos = p.Marcos.ToList();
        // O próximo prazo é o primeiro que ainda não venceu; os vencidos já aparecem em EntregasAtrasadas (#40).
        var abertas = entregas.Where(e => e.Estado != EstadoEntrega.Aprovada && e.Prazo >= Hoje).Select(e => e.Prazo).Order().ToList();
        return new ProjetoResumoDto(
            p.Id,
            p.Nome,
            p.EmpresaId,
            Rotulos.Financiador[p.Financiador],
            Rotulos.StatusProjeto[p.Status],
            Mapeamento.Iso(p.Inicio),
            Mapeamento.Iso(p.Fim),
            p.TrlAtual,
            p.TrlMeta,
            Mapeamento.Iso(p.ProximaPrestacaoContas),
            p.Participacoes.Select(x => x.UsuarioId).Order().ToList(),
            empresas.GetValueOrDefault(p.EmpresaId, ""),
            marcos.Count,
            marcos.Count(m => Marco.EstadoDe(entregas.Where(e => e.MarcoId == m.Id).Select(e => e.Estado)) == EstadoMarco.Concluido),
            entregas.Count,
            entregas.Count(e => e.Estado == EstadoEntrega.Aprovada),
            entregas.Count(e => e.EstaAtrasada(Hoje)),
            entregas.Count(e => e.AguardaDecisao),
            abertas.Count > 0 ? Mapeamento.Iso(abertas[0]) : null);
    }

    private Task<List<Projeto>> ProjetosVisiveisAsync(CancellationToken ct) =>
        db.Projetos.AsNoTracking()
            .Include(p => p.Marcos)
            .Include(p => p.Participacoes)
            .AsSplitQuery()
            .OrderBy(p => p.Id)
            .ToListAsync(ct);

    private async Task<List<Entrega>> EntregasAsync(IEnumerable<string> projetoIds, CancellationToken ct)
    {
        var ids = projetoIds.ToList();
        return await ComFilhos(db.Entregas.AsNoTracking()).Where(e => ids.Contains(e.ProjetoId)).ToListAsync(ct);
    }

    private static IQueryable<Entrega> ComFilhos(IQueryable<Entrega> consulta) =>
        consulta.Include(e => e.Evidencias).Include(e => e.Comentarios).Include(e => e.Decisoes).AsSplitQuery();

    // O nome da empresa parceira não é segredo para quem já enxerga o projeto.
    private Task<Dictionary<string, string>> NomesDasEmpresasAsync(IEnumerable<Projeto> projetos, CancellationToken ct)
    {
        var ids = projetos.Select(p => p.EmpresaId).Distinct().ToList();
        return db.Organizacoes.AsNoTracking().Where(o => ids.Contains(o.Id)).ToDictionaryAsync(o => o.Id, o => o.Nome, ct);
    }

    public async Task<IReadOnlyList<Application.Sessao.PessoaDto>> PessoasAsync(CancellationToken ct)
    {
        if (contexto.UsuarioId is not { } eu) return [];

        // Projetos já vêm filtrados pela visibilidade; os participantes saem deles.
        var ids = (await db.Projetos.SelectMany(p => p.Participacoes.Select(x => x.UsuarioId)).ToListAsync(ct)).ToHashSet();
        ids.Add(eu);
        if (contexto.Papel == Papel.GestorPMO && contexto.OrganizacaoId is { } instituto)
            ids.UnionWith(await db.Vinculos.Where(v => v.OrganizacaoId == instituto).Select(v => v.UsuarioId).ToListAsync(ct));

        return (await db.Usuarios.AsNoTracking()
                .Include(u => u.Vinculos).ThenInclude(v => v.Organizacao)
                .Where(u => ids.Contains(u.Id))
                .ToListAsync(ct))
            .Select(u => (Usuario: u, Vinculo: Mapeamento.VinculoPrincipal(u.Vinculos)))
            .Where(x => x.Vinculo is not null)
            .OrderBy(x => x.Usuario.Nome, StringComparer.Create(System.Globalization.CultureInfo.InvariantCulture, ignoreCase: true))
            .Select(x => Mapeamento.Pessoa(x.Usuario, x.Vinculo!))
            .ToList();
    }
}
