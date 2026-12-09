using System.Globalization;
using Rotta.Application.Leitura;
using Rotta.Application.Sessao;
using Rotta.Domain.Comum;
using Rotta.Domain.Organizacoes;
using Rotta.Domain.Projetos;

namespace Rotta.Infrastructure.Consultas;

/// <summary>Do domínio para o formato do contrato.</summary>
internal static class Mapeamento
{
    // Brasil sem horário de verão desde 2019: o dia de um momento é o dia em UTC-3.
    private static readonly TimeSpan FusoBrasilia = TimeSpan.FromHours(-3);

    public static string Iso(DateOnly data) => data.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

    /// <summary>Data (AAAA-MM-DD) de um momento, no horário de Brasília.</summary>
    public static string Dia(DateTimeOffset momento) => Iso(DateOnly.FromDateTime(momento.ToOffset(FusoBrasilia).DateTime));

    public static PessoaDto Pessoa(Usuario usuario, Vinculo vinculo) => new(
        usuario.Id,
        usuario.Email,
        usuario.Nome,
        vinculo.Cargo,
        Rotulos.Papel[vinculo.Papel],
        vinculo.Organizacao.Nome,
        vinculo.Papel == Papel.RepresentanteEmpresa ? vinculo.OrganizacaoId : null);

    /// <summary>Vínculo principal: instituto antes de empresa (o mesmo critério da sessão).</summary>
    public static Vinculo? VinculoPrincipal(IEnumerable<Vinculo> vinculos) =>
        vinculos.OrderBy(v => v.Organizacao.Tipo == TipoOrganizacao.Instituto ? 0 : 1).ThenBy(v => v.OrganizacaoId).FirstOrDefault();

    public static EntregaDto Entrega(Entrega e)
    {
        var vigente = e.DecisaoVigente;
        return new EntregaDto(
            e.Id,
            e.ProjetoId,
            e.MarcoId,
            e.Titulo,
            e.Descricao,
            e.ResponsavelId,
            Iso(e.Prazo),
            Rotulos.EstadoEntrega[e.Estado],
            e.Evidencias.OrderBy(x => x.EnviadaEm).ThenBy(x => x.Id) // da mais antiga para a mais nova: a recém-enviada é a última
                .Select(x => new EvidenciaDto(x.Id, x.NomeArquivo, TamanhoKb(x.TamanhoBytes), x.Descricao, x.EnviadaPorId, Dia(x.EnviadaEm)))
                .ToList(),
            e.Comentarios.OrderBy(x => x.CriadoEm).ThenBy(x => x.Id)
                .Select(x => new ComentarioDto(x.Id, x.AutorId, x.Texto, Dia(x.CriadoEm)))
                .ToList(),
            e.Estado == EstadoEntrega.Aprovada && vigente is not null ? new AprovacaoDto(vigente.PorId, Dia(vigente.Em)) : null,
            e.Estado == EstadoEntrega.Devolvida && vigente is not null ? new DevolucaoDto(vigente.PorId, Dia(vigente.Em), vigente.Motivo ?? "") : null);
    }

    public static int TamanhoKb(long bytes) => (int)Math.Max(1, Math.Round(bytes / 1024.0, MidpointRounding.AwayFromZero));

    public static EventoHistoricoDto Evento(Domain.Auditoria.EventoAuditoria e) =>
        new(e.Id, e.EntregaId, e.ProjetoId!, e.Texto, Dia(e.Em));
}
