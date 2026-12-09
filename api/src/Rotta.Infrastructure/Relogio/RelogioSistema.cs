using Rotta.Application.Abstracoes;

namespace Rotta.Infrastructure.Relogio;

/// <summary>Relógio de produção: usa a data real, em UTC.</summary>
public sealed class RelogioSistema(TimeProvider tempo) : IRelogio
{
    public DateTimeOffset Agora => tempo.GetUtcNow();

    public DateOnly Hoje => DateOnly.FromDateTime(Agora.UtcDateTime);
}
