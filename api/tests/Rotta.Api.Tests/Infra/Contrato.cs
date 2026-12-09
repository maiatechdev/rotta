using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using YamlDotNet.Serialization;

namespace Rotta.Api.Tests.Infra;

/// <summary>
/// Confere uma resposta JSON contra um schema de docs/api/openapi.yaml, de forma estrita:
/// campo obrigatório faltando, campo que o contrato não tem, tipo, enum ou formato de data
/// errados viram falha. É a prova de que a API devolve a forma que o front (tipos.ts) espera.
/// </summary>
public static class Contrato
{
    private static readonly Lazy<JsonNode> Especificacao = new(Carregar);

    private static JsonNode Carregar()
    {
        var pasta = new DirectoryInfo(AppContext.BaseDirectory);
        while (pasta is not null && !File.Exists(Path.Combine(pasta.FullName, "docs", "api", "openapi.yaml")))
            pasta = pasta.Parent;
        if (pasta is null) throw new FileNotFoundException("docs/api/openapi.yaml não encontrado acima da pasta dos testes.");

        var yaml = new DeserializerBuilder().Build()
            .Deserialize<object>(File.ReadAllText(Path.Combine(pasta.FullName, "docs", "api", "openapi.yaml")));
        var json = new SerializerBuilder().JsonCompatible().Build().Serialize(yaml);
        return JsonNode.Parse(json)!;
    }

    /// <summary>Falha o teste com a lista de diferenças, se houver.</summary>
    public static void Valida(string nomeDoSchema, JsonElement valor)
    {
        var erros = new List<string>();
        Validar(valor, Schema(nomeDoSchema), "$", erros);
        Assert.True(erros.Count == 0, $"Resposta fora do contrato {nomeDoSchema}:\n- " + string.Join("\n- ", erros));
    }

    /// <summary>Lista: cada item contra o schema.</summary>
    public static void ValidaLista(string nomeDoSchema, JsonElement lista)
    {
        Assert.Equal(JsonValueKind.Array, lista.ValueKind);
        foreach (var item in lista.EnumerateArray()) Valida(nomeDoSchema, item);
    }

    private static JsonNode Schema(string nome) =>
        Especificacao.Value["components"]!["schemas"]![nome] ?? throw new ArgumentException($"Schema {nome} não existe no contrato.");

    private static JsonNode Resolver(JsonNode schema)
    {
        while (schema["$ref"] is { } referencia)
            schema = Schema(referencia.GetValue<string>().Split('/')[^1]);
        return schema;
    }

    private static void Validar(JsonElement valor, JsonNode schema, string caminho, List<string> erros)
    {
        schema = Resolver(schema);

        if (schema["oneOf"] is JsonArray alternativas)
        {
            var algumaServe = alternativas.Any(alt =>
            {
                var parciais = new List<string>();
                Validar(valor, alt!, caminho, parciais);
                return parciais.Count == 0;
            });
            if (!algumaServe) erros.Add($"{caminho}: não bate com nenhuma alternativa de oneOf");
            return;
        }

        if (schema["allOf"] is JsonArray || schema["properties"] is not null || TipoDe(schema) == "object")
        {
            ValidarObjeto(valor, schema, caminho, erros);
            return;
        }

        switch (TipoDe(schema))
        {
            case "null":
                if (valor.ValueKind != JsonValueKind.Null) erros.Add($"{caminho}: esperava null");
                break;
            case "array":
                if (valor.ValueKind != JsonValueKind.Array) { erros.Add($"{caminho}: esperava lista"); break; }
                var i = 0;
                foreach (var item in valor.EnumerateArray()) Validar(item, schema["items"]!, $"{caminho}[{i++}]", erros);
                break;
            case "integer":
                if (valor.ValueKind != JsonValueKind.Number || !valor.TryGetInt64(out _)) erros.Add($"{caminho}: esperava inteiro");
                break;
            case "number":
                if (valor.ValueKind != JsonValueKind.Number) erros.Add($"{caminho}: esperava número");
                break;
            case "boolean":
                if (valor.ValueKind is not (JsonValueKind.True or JsonValueKind.False)) erros.Add($"{caminho}: esperava booleano");
                break;
            case "string":
                if (valor.ValueKind != JsonValueKind.String) { erros.Add($"{caminho}: esperava texto, veio {valor.ValueKind}"); break; }
                var texto = valor.GetString()!;
                if (schema["enum"] is JsonArray opcoes && opcoes.All(o => o!.GetValue<string>() != texto))
                    erros.Add($"{caminho}: \"{texto}\" fora do enum");
                if (schema["format"]?.ToString() == "date" && !Regex.IsMatch(texto, @"^\d{4}-\d{2}-\d{2}$"))
                    erros.Add($"{caminho}: \"{texto}\" não é data AAAA-MM-DD");
                if (schema["pattern"] is { } padrao && !Regex.IsMatch(texto, padrao.GetValue<string>()))
                    erros.Add($"{caminho}: \"{texto}\" fora do padrão {padrao}");
                break;
        }
    }

    private static void ValidarObjeto(JsonElement valor, JsonNode schema, string caminho, List<string> erros)
    {
        if (valor.ValueKind != JsonValueKind.Object) { erros.Add($"{caminho}: esperava objeto, veio {valor.ValueKind}"); return; }

        var propriedades = new Dictionary<string, JsonNode>();
        var obrigatorios = new HashSet<string>();
        var aceitaExtras = false;
        Juntar(schema, propriedades, obrigatorios, ref aceitaExtras);

        foreach (var nome in obrigatorios.Where(n => !valor.TryGetProperty(n, out _)))
            erros.Add($"{caminho}.{nome}: obrigatório e ausente");

        foreach (var campo in valor.EnumerateObject())
        {
            if (propriedades.TryGetValue(campo.Name, out var sub)) Validar(campo.Value, sub, $"{caminho}.{campo.Name}", erros);
            else if (!aceitaExtras) erros.Add($"{caminho}.{campo.Name}: o contrato não tem este campo");
        }
    }

    private static void Juntar(JsonNode schema, Dictionary<string, JsonNode> propriedades, HashSet<string> obrigatorios, ref bool aceitaExtras)
    {
        schema = Resolver(schema);
        if (schema["allOf"] is JsonArray partes)
            foreach (var parte in partes) Juntar(parte!, propriedades, obrigatorios, ref aceitaExtras);
        if (schema["properties"] is JsonObject props)
            foreach (var (nome, sub) in props) propriedades[nome] = sub!;
        if (schema["required"] is JsonArray req)
            foreach (var r in req) obrigatorios.Add(r!.GetValue<string>());
        // O YAML vira JSON com escalares como texto: "false" também conta como falso.
        if (schema["additionalProperties"] is { } extras && extras.ToString() is not ("false" or "False"))
            aceitaExtras = true;
    }

    private static string? TipoDe(JsonNode schema) =>
        schema["type"] is JsonValue tipo ? tipo.GetValue<string>() : null;
}
