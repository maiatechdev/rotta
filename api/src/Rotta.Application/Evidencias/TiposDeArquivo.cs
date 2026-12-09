using System.IO.Compression;

namespace Rotta.Application.Evidencias;

/// <summary>
/// Confere o tipo do arquivo pelo conteúdo (assinatura dos primeiros bytes e, nos arquivos do
/// Office, pela estrutura interna), e exige que a extensão diga a mesma coisa. Um texto
/// renomeado para .pdf, ou um PNG chamado de .pdf, é recusado.
/// Lista aceita: PDF, PNG, JPG, DOCX e XLSX (CLAUDE.md, seção 8).
/// </summary>
public static class TiposDeArquivo
{
    public const string Pdf = "application/pdf";
    public const string Png = "image/png";
    public const string Jpeg = "image/jpeg";
    public const string Docx = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    public const string Xlsx = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    private static readonly Dictionary<string, string> PorExtensao = new(StringComparer.OrdinalIgnoreCase)
    {
        [".pdf"] = Pdf,
        [".png"] = Png,
        [".jpg"] = Jpeg,
        [".jpeg"] = Jpeg,
        [".docx"] = Docx,
        [".xlsx"] = Xlsx,
    };

    /// <summary>O tipo do arquivo, se o conteúdo e a extensão concordam e estão na lista; senão, nulo.</summary>
    public static string? Detectar(Stream conteudo, string nomeArquivo)
    {
        if (!PorExtensao.TryGetValue(Path.GetExtension(nomeArquivo), out var pelaExtensao)) return null;
        var peloConteudo = PeloConteudo(conteudo);
        return peloConteudo == pelaExtensao ? peloConteudo : null;
    }

    private static string? PeloConteudo(Stream conteudo)
    {
        if (!conteudo.CanSeek) throw new ArgumentException("O conteúdo precisa permitir voltar ao início.", nameof(conteudo));
        conteudo.Position = 0;
        Span<byte> inicio = stackalloc byte[8];
        var lidos = conteudo.ReadAtLeast(inicio, inicio.Length, throwOnEndOfStream: false);
        conteudo.Position = 0;
        inicio = inicio[..lidos];

        if (inicio.StartsWith("%PDF-"u8)) return Pdf;
        if (inicio.StartsWith(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A })) return Png;
        if (inicio.StartsWith(new byte[] { 0xFF, 0xD8, 0xFF })) return Jpeg;
        if (inicio.StartsWith("PK\x03\x04"u8)) return OfficeOpenXml(conteudo);
        return null;
    }

    /// <summary>DOCX e XLSX são ZIPs; o que os distingue é a parte principal lá dentro.</summary>
    private static string? OfficeOpenXml(Stream conteudo)
    {
        try
        {
            using var zip = new ZipArchive(conteudo, ZipArchiveMode.Read, leaveOpen: true);
            var nomes = zip.Entries.Select(e => e.FullName).ToHashSet(StringComparer.Ordinal);
            if (!nomes.Contains("[Content_Types].xml")) return null;
            if (nomes.Contains("word/document.xml")) return Docx;
            if (nomes.Contains("xl/workbook.xml")) return Xlsx;
            return null;
        }
        catch (InvalidDataException)
        {
            return null;
        }
        finally
        {
            conteudo.Position = 0;
        }
    }
}
