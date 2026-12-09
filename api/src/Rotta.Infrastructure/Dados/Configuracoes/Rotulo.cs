using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Rotta.Infrastructure.Dados.Configuracoes;

/// <summary>
/// Grava um enum como o rótulo do contrato (texto) e protege a coluna com CHECK.
/// Estados como texto, nunca como número mágico (CLAUDE.md, seção 10).
/// </summary>
internal static class Rotulo
{
    public static PropertyBuilder<TEnum> ComoRotulo<TEntidade, TEnum>(
        this PropertyBuilder<TEnum> propriedade,
        EntityTypeBuilder<TEntidade> entidade,
        IReadOnlyDictionary<TEnum, string> rotulos,
        string tabela,
        string coluna)
        where TEntidade : class
        where TEnum : struct, Enum
    {
        var inverso = rotulos.ToDictionary(par => par.Value, par => par.Key);
        propriedade
            .HasConversion(new ValueConverter<TEnum, string>(v => rotulos[v], s => inverso[s]))
            .HasMaxLength(40);

        var permitidos = string.Join(", ", rotulos.Values.Select(r => $"'{r}'"));
        entidade.ToTable(t => t.HasCheckConstraint($"ck_{tabela}_{coluna}", $"{coluna} IN ({permitidos})"));
        return propriedade;
    }
}
