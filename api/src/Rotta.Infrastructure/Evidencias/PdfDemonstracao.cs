using System.Text;

namespace Rotta.Infrastructure.Evidencias;

/// <summary>
/// PDF mínimo de uma página para as evidências do seed, que não têm arquivo de verdade.
/// Mesmo conteúdo do protótipo (src/mocks/pdf.ts). Evidência enviada pela API sempre tem arquivo.
/// </summary>
internal static class PdfDemonstracao
{
    private static readonly Encoding Latin1 = Encoding.Latin1;

    public static byte[] Gerar(IReadOnlyList<string> linhas)
    {
        static string Escapar(string t) => t.Replace("\\", "\\\\").Replace("(", "\\(").Replace(")", "\\)");
        var texto = string.Join('\n', linhas.Select((linha, i) =>
            $"BT /F1 {(i == 0 ? 16 : 11)} Tf 56 {780 - i * 24} Td ({Escapar(linha)}) Tj ET"));

        string[] objetos =
        [
            "<< /Type /Catalog /Pages 2 0 R >>",
            "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
            "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
            $"<< /Length {Latin1.GetByteCount(texto)} >>\nstream\n{texto}\nendstream",
            "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
        ];

        var corpo = new StringBuilder("%PDF-1.4\n");
        var posicoes = new List<int>();
        for (var i = 0; i < objetos.Length; i++)
        {
            posicoes.Add(Latin1.GetByteCount(corpo.ToString()));
            corpo.Append($"{i + 1} 0 obj\n{objetos[i]}\nendobj\n");
        }
        var inicioXref = Latin1.GetByteCount(corpo.ToString());
        corpo.Append($"xref\n0 {objetos.Length + 1}\n0000000000 65535 f \n");
        foreach (var p in posicoes) corpo.Append($"{p:D10} 00000 n \n");
        corpo.Append($"trailer\n<< /Size {objetos.Length + 1} /Root 1 0 R >>\nstartxref\n{inicioXref}\n%%EOF");

        return Latin1.GetBytes(corpo.ToString());
    }
}
