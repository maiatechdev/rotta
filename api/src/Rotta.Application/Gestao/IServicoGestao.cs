using Rotta.Application.Leitura;

namespace Rotta.Application.Gestao;

/// <summary>
/// O que só a gestão do instituto faz (#61): criar projetos e entregas, ver a organização e
/// convidar pessoas. Outro papel: <see cref="Comum.SemPermissaoException"/> (403), antes de
/// qualquer outra checagem. Dado inválido: <see cref="Comum.DadoInvalidoException"/> (422).
/// A auditoria é gravada pelo banco, na mesma transação.
/// </summary>
public interface IServicoGestao
{
    public const int NomeMaximo = 200;
    public const int TextoMaximo = 4000;
    public const int MarcosMaximo = 20;

    /// <summary>
    /// Cria o projeto no instituto de quem cria, com a empresa parceira (achada pelo nome ou
    /// criada) e os marcos. Convida o representante da empresa pelo e-mail informado, a menos
    /// que o e-mail já tenha conta ou convite pendente.
    /// </summary>
    Task<ProjetoDetalheDto> CriarProjetoAsync(NovoProjetoPedido pedido, CancellationToken ct);

    /// <summary>Nulo: o projeto não existe ou é de outro instituto (404). O responsável passa a participar.</summary>
    Task<EntregaDto?> CriarEntregaAsync(string projetoId, NovaEntregaPedido pedido, CancellationToken ct);

    /// <summary>Membros do instituto e das empresas com projetos nele, e os convites pendentes.</summary>
    Task<OrganizacaoDto> OrganizacaoAsync(CancellationToken ct);

    /// <summary>
    /// E-mail que já tem conta ou convite pendente no instituto:
    /// <see cref="Domain.Comum.RegraVioladaException"/> (409).
    /// </summary>
    Task<(ConviteDto Convite, LinkConviteDto Link)> ConvidarAsync(NovoConvitePedido pedido, CancellationToken ct);

    /// <summary>
    /// Gera um link novo para um convite pendente; o anterior deixa de valer.
    /// Nulo: o convite não existe, é de outro instituto ou não está mais pendente (404).
    /// </summary>
    Task<LinkConviteDto?> GerarLinkAsync(string conviteId, CancellationToken ct);
}
