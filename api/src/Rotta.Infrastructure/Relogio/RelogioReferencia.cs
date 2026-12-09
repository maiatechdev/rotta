using Rotta.Application.Abstracoes;

namespace Rotta.Infrastructure.Relogio;

/// <summary>
/// Relógio do ambiente de demonstração: "hoje" é uma data de referência fixa.
/// O momento continua real, para a auditoria registrar quando a ação aconteceu de fato.
/// </summary>
public sealed class RelogioReferencia(TimeProvider tempo, DateOnly dataReferencia) : IRelogio
{
    public DateTimeOffset Agora => tempo.GetUtcNow();

    public DateOnly Hoje => dataReferencia;
}
