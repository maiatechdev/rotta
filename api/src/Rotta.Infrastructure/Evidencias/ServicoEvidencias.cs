using Microsoft.EntityFrameworkCore;
using Rotta.Application.Abstracoes;
using Rotta.Application.Comum;
using Rotta.Application.Evidencias;
using Rotta.Application.Leitura;
using Rotta.Domain.Comum;
using Rotta.Domain.Projetos;
using Rotta.Infrastructure.Consultas;
using Rotta.Infrastructure.Dados;

namespace Rotta.Infrastructure.Evidencias;

public sealed class ServicoEvidencias(
    RottaDbContext db,
    IContextoUsuario contexto,
    IRelogio relogio,
    IArmazenamentoArquivos armazenamento,
    IConsultas consultas) : IServicoEvidencias
{
    private const int DescricaoMaxima = 280;

    public async Task<(FalhaEnvio, EntregaDto?)> RegistrarAsync(string entregaId, ArquivoParaEnvio arquivo, string? descricao, CancellationToken ct)
    {
        // 1. Existe e a pessoa enxerga (filtro de visibilidade). Senão, 404.
        var entrega = await db.Entregas.Include(e => e.Evidencias).FirstOrDefaultAsync(e => e.Id == entregaId, ct);
        if (entrega is null) return (FalhaEnvio.NaoEncontrada, null);

        // 2. Só o pesquisador; como a entrega está visível, ele participa do projeto.
        if (contexto.Papel != Papel.Pesquisador) throw new SemPermissaoException("Só os pesquisadores do projeto enviam evidências.");

        // 3. Estado: Planejada, Em execução ou Devolvida. Senão, 409.
        if (!entrega.AceitaEvidencia)
            throw new RegraVioladaException("Esta entrega já foi enviada para aprovação. Atualize a página para ver o estado atual.");

        // 4. Dados do envio.
        var texto = descricao?.Trim() ?? "";
        if (texto.Length is 0 or > DescricaoMaxima) return (FalhaEnvio.DescricaoInvalida, null);
        if (arquivo.Tamanho > IServicoEvidencias.TamanhoMaximo) return (FalhaEnvio.ArquivoGrande, null);
        if (arquivo.Tamanho == 0) return (FalhaEnvio.TipoNaoAceito, null);

        // 5. Tipo pelo conteúdo, conferido com a extensão.
        await using var copia = new MemoryStream();
        await arquivo.Conteudo.CopyToAsync(copia, ct);
        if (copia.Length > IServicoEvidencias.TamanhoMaximo) return (FalhaEnvio.ArquivoGrande, null);
        var nome = NomeSeguro(arquivo.NomeOriginal);
        var tipo = TiposDeArquivo.Detectar(copia, nome);
        if (tipo is null) return (FalhaEnvio.TipoNaoAceito, null);

        // 6. Grava o arquivo com nome gerado pelo servidor; depois o banco (evento de auditoria junto).
        var chave = Ids.Novo();
        copia.Position = 0;
        await armazenamento.GravarAsync(chave, copia, tipo, ct);
        try
        {
            entrega.RegistrarEvidencia(new Evidencia(Ids.Novo(), entrega.Id, nome, tipo, copia.Length, chave, texto, contexto.UsuarioId!, relogio.Agora));
            await db.SaveChangesAsync(ct);
        }
        catch
        {
            // Sem registro no banco, o arquivo não pode ficar órfão no armazenamento.
            await armazenamento.ApagarAsync(chave, CancellationToken.None);
            throw;
        }

        return (FalhaEnvio.Nenhuma, await consultas.EntregaAsync(entrega.Id, ct));
    }

    public async Task<ArquivoParaDownload?> AbrirArquivoAsync(string evidenciaId, CancellationToken ct)
    {
        var evidencia = await db.Evidencias.AsNoTracking().FirstOrDefaultAsync(e => e.Id == evidenciaId, ct);
        if (evidencia is null) return null;

        if (evidencia.ChaveArmazenamento is { } chave)
        {
            var conteudo = await armazenamento.AbrirAsync(chave, ct);
            return conteudo is null ? null : new ArquivoParaDownload(conteudo, evidencia.NomeArquivo, evidencia.TipoConteudo);
        }

        // Evidência do seed, sem arquivo: um PDF fictício com os dados dela, como no protótipo.
        var entrega = await db.Entregas.AsNoTracking().SingleAsync(e => e.Id == evidencia.EntregaId, ct);
        var autor = await db.Usuarios.AsNoTracking().Where(u => u.Id == evidencia.EnviadaPorId).Select(u => u.Nome).FirstOrDefaultAsync(ct) ?? "";
        var data = DateOnly.ParseExact(Mapeamento.Dia(evidencia.EnviadaEm), "yyyy-MM-dd").ToString("dd/MM/yyyy");
        var pdf = PdfDemonstracao.Gerar(
        [
            evidencia.NomeArquivo,
            $"Entrega: {entrega.Titulo}",
            $"Enviada por {autor} em {data}",
            evidencia.Descricao,
            "Documento fictício, gerado só para a demonstração.",
        ]);
        return new ArquivoParaDownload(new MemoryStream(pdf), evidencia.NomeArquivo, TiposDeArquivo.Pdf);
    }

    /// <summary>Só o nome (sem pastas), sem caracteres de controle, com até 255 caracteres.</summary>
    private static string NomeSeguro(string original)
    {
        var nome = Path.GetFileName(original.Replace('\\', '/')).Trim();
        nome = new string(nome.Where(c => !char.IsControl(c)).ToArray());
        if (nome.Length > 255)
        {
            var extensao = Path.GetExtension(nome);
            nome = nome[..(255 - extensao.Length)] + extensao;
        }
        return nome.Length == 0 ? "arquivo" : nome;
    }
}
