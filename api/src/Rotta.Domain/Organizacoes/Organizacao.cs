using Rotta.Domain.Comum;

namespace Rotta.Domain.Organizacoes;

/// <summary>ICT (instituto, o tenant) ou empresa parceira.</summary>
public class Organizacao
{
    public string Id { get; private set; } = default!;
    public string Nome { get; private set; } = default!;
    public TipoOrganizacao Tipo { get; private set; }

    private Organizacao() { }

    public Organizacao(string id, string nome, TipoOrganizacao tipo)
    {
        Id = id;
        Nome = nome;
        Tipo = tipo;
    }
}
