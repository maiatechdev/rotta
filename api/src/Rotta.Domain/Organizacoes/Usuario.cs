namespace Rotta.Domain.Organizacoes;

/// <summary>
/// Pessoa que entra no sistema. A credencial (hash de senha, bloqueio) fica na conta do
/// ASP.NET Identity, em Rotta.Infrastructure, com o mesmo id.
/// </summary>
public class Usuario
{
    public string Id { get; private set; } = default!;
    public string Nome { get; private set; } = default!;
    public string Email { get; private set; } = default!;

    private readonly List<Vinculo> _vinculos = [];
    public IReadOnlyCollection<Vinculo> Vinculos => _vinculos;

    private Usuario() { }

    public Usuario(string id, string nome, string email)
    {
        Id = id;
        Nome = nome;
        Email = email.Trim().ToLowerInvariant();
    }

    public Vinculo Vincular(Organizacao organizacao, Comum.Papel papel, string cargo)
    {
        var vinculo = new Vinculo(Id, organizacao.Id, papel, cargo);
        _vinculos.Add(vinculo);
        return vinculo;
    }
}
