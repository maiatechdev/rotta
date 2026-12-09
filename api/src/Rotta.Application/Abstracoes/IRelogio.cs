namespace Rotta.Application.Abstracoes;

/// <summary>
/// Fonte única de "agora" e "hoje" para as regras de prazo.
/// Em produção é a data real; no ambiente de demonstração é uma data de referência fixa,
/// para os prazos da demo não envelhecerem.
/// </summary>
public interface IRelogio
{
    /// <summary>Momento atual em UTC.</summary>
    DateTimeOffset Agora { get; }

    /// <summary>Data de hoje usada para calcular prazos e atrasos.</summary>
    DateOnly Hoje { get; }
}
