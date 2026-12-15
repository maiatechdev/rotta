using System.Text.Json.Serialization;

namespace Rotta.Application.Leitura;

// Respostas no formato exato de src/domain/tipos.ts e docs/api/openapi.yaml.
// Campos opcionais do contrato (com "?") somem quando nulos; campos "| null" saem como null.

public sealed record EvidenciaDto(string Id, string NomeArquivo, int TamanhoKb, string Descricao, string EnviadaPor, string EnviadaEm);

public sealed record ComentarioDto(string Id, string AutorId, string Texto, string CriadoEm);

public sealed record AprovacaoDto(string PorId, string Em);

public sealed record DevolucaoDto(string PorId, string Em, string Motivo);

public sealed record EntregaDto(
    string Id,
    string ProjetoId,
    string MarcoId,
    string Titulo,
    string Descricao,
    string ResponsavelId,
    string Prazo,
    string Estado,
    IReadOnlyList<EvidenciaDto> Evidencias,
    IReadOnlyList<ComentarioDto> Comentarios,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] AprovacaoDto? Aprovacao,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] DevolucaoDto? Devolucao);

public sealed record MarcoDetalheDto(
    string Id, string ProjetoId, int Ordem, string Titulo, string Prazo, string Estado, IReadOnlyList<EntregaDto> Entregas);

public sealed record EventoHistoricoDto(
    string Id,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? EntregaId,
    string ProjetoId,
    string Texto,
    string Em);

/// <summary>ProjetoResumo: Projeto com os números derivados.</summary>
public record ProjetoResumoDto(
    string Id,
    string Nome,
    string EmpresaId,
    string Financiador,
    string Status,
    string Inicio,
    string Fim,
    int TrlAtual,
    int TrlMeta,
    string ProximaPrestacaoContas,
    IReadOnlyList<string> ParticipantesIds,
    string EmpresaNome,
    int TotalMarcos,
    int MarcosConcluidos,
    int TotalEntregas,
    int EntregasAprovadas,
    int EntregasAtrasadas,
    int AguardandoAprovacao,
    string? ProximoPrazo);

/// <summary>ProjetoDetalhe: resumo com marcos, participantes e histórico (mesmo nível no JSON).</summary>
public sealed record ProjetoDetalheDto : ProjetoResumoDto
{
    public ProjetoDetalheDto(
        ProjetoResumoDto resumo,
        IReadOnlyList<MarcoDetalheDto> marcos,
        IReadOnlyList<Sessao.PessoaDto> participantes,
        IReadOnlyList<EventoHistoricoDto> historico) : base(resumo)
    {
        Marcos = marcos;
        Participantes = participantes;
        Historico = historico;
    }

    public IReadOnlyList<MarcoDetalheDto> Marcos { get; init; }
    public IReadOnlyList<Sessao.PessoaDto> Participantes { get; init; }
    public IReadOnlyList<EventoHistoricoDto> Historico { get; init; }
}

public sealed record EntregaComProjetoDto(EntregaDto Entrega, string ProjetoNome);

public sealed record ProximaPrestacaoDto(
    string ProjetoId, string ProjetoNome, string Financiador, string Data, int EntregasAprovadas, int TotalEntregas);

public sealed record VisaoGeralDto(
    int ProjetosAtivos,
    int AguardandoAprovacao,
    int Atrasadas,
    ProximaPrestacaoDto? ProximaPrestacao,
    IReadOnlyList<EntregaComProjetoDto> Atrasos,
    IReadOnlyList<EntregaComProjetoDto> Aguardando,
    IReadOnlyList<EntregaComProjetoDto> ProximosPrazos,
    IReadOnlyList<EventoHistoricoDto> Atividade);

/// <param name="MotivoDevolucao">Só na entrega devolvida: o que a empresa pediu, para a lista já dizer o que refazer (#40).</param>
public sealed record EntregaPessoalDto(string Id, string Titulo, string ProjetoId, string ProjetoNome, string Estado, string Prazo, string? MotivoDevolucao);

// ── Relatório do período (#62) ───────────────────────────────────────────────────────────

public sealed record PeriodoDto(string Inicio, string Fim);

public sealed record ResumoRelatorioDto(
    int EntregasAprovadas, int TotalEntregas, int Evidencias, int MarcosConcluidos, int TotalMarcos, int EntregasAtrasadas, int AprovadasAposPrazo);

public sealed record PendenciasRelatorioDto(int NaoAprovadas, int SemEvidencia);

/// <summary>Entrega que ainda não entra no período: aparece à parte, sem contar como pendência.</summary>
public sealed record EntregaFuturaDto(string Id, int MarcoOrdem, string Titulo, string Prazo);

/// <summary>
/// Relatório do período montado no servidor: só as entregas que entram no período, com evidências e
/// aprovações, os números do resumo e o que fica para os próximos períodos.
/// </summary>
public sealed record RelatorioDto(
    ProjetoResumoDto Projeto,
    PeriodoDto Periodo,
    string GeradoEm,
    ResumoRelatorioDto Resumo,
    IReadOnlyList<MarcoDetalheDto> Marcos,
    PendenciasRelatorioDto Pendencias,
    IReadOnlyList<EntregaFuturaDto> ProximosPeriodos);
