using System.IO.Compression;
using System.Net;
using System.Net.Http.Headers;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Rotta.Api.Tests.Infra;
using static Rotta.Api.Tests.Infra.Estado;

namespace Rotta.Api.Tests;

/// <summary>Envio de evidência com arquivo real e download protegido (#57), o passo 3 da demo.</summary>
public class EvidenciasTests(FabricaComBanco fabrica) : IClassFixture<FabricaComBanco>
{
    private const string Senha = FabricaComBanco.SenhaDemo;
    private const int MB = 1024 * 1024;

    // ── Arquivos de teste ────────────────────────────────────────────────────────────────

    private static byte[] Pdf(string texto = "Relatório de ensaio") =>
        Encoding.Latin1.GetBytes($"%PDF-1.4\n% {texto}\n1 0 obj << /Type /Catalog >> endobj\n%%EOF");

    private static byte[] Png() => [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52];

    private static byte[] Jpg() => [0xFF, 0xD8, 0xFF, 0xE0, 0, 0x10, 0x4A, 0x46, 0x49, 0x46, 0];

    private static byte[] Office(string partePrincipal)
    {
        using var memoria = new MemoryStream();
        using (var zip = new ZipArchive(memoria, ZipArchiveMode.Create, leaveOpen: true))
        {
            foreach (var parte in new[] { "[Content_Types].xml", partePrincipal })
            {
                using var escrita = new StreamWriter(zip.CreateEntry(parte).Open());
                escrita.Write("<?xml version=\"1.0\"?><x/>");
            }
        }
        return memoria.ToArray();
    }

    private static byte[] Grande(int tamanho)
    {
        var bytes = new byte[tamanho];
        Pdf().CopyTo(bytes, 0);
        return bytes;
    }

    // ── Apoio ────────────────────────────────────────────────────────────────────────────

    private async Task<ClienteRotta> ComoAsync(string pessoa)
    {
        var cliente = fabrica.NovoCliente();
        var email = pessoa is "carlos" or "helena" ? $"{pessoa}@empresa.exemplo" : $"{pessoa}@instituto.exemplo";
        Esperado(HttpStatusCode.OK, await cliente.EntrarAsync(email, Senha));
        return cliente;
    }

    private static async Task<HttpResponseMessage> EnviarAsync(
        ClienteRotta cliente, string entregaId, byte[]? arquivo, string nome, string? descricao = "Relatório revisado", bool comToken = true)
    {
        var formulario = new MultipartFormDataContent();
        if (arquivo is not null)
        {
            var parte = new ByteArrayContent(arquivo);
            parte.Headers.ContentType = new MediaTypeHeaderValue("application/octet-stream"); // o tipo declarado não vale nada
            formulario.Add(parte, "arquivo", nome);
        }
        if (descricao is not null) formulario.Add(new StringContent(descricao), "descricao");

        var requisicao = new HttpRequestMessage(HttpMethod.Post, $"/api/entregas/{entregaId}/evidencias") { Content = formulario };
        if (comToken) requisicao.Headers.Add("X-XSRF-TOKEN", cliente.TokenXsrf);
        return await cliente.Http.SendAsync(requisicao);
    }

    private async Task<string> EstadoNoBancoAsync(string entregaId)
    {
        await using var db = fabrica.Contexto(new Como(null, null, null));
        var estado = await db.Entregas.IgnoreQueryFilters().Where(e => e.Id == entregaId).Select(e => e.Estado).SingleAsync();
        return Rotta.Domain.Comum.Rotulos.EstadoEntrega[estado];
    }

    // ── Envio com sucesso ────────────────────────────────────────────────────────────────

    [Fact]
    public async Task Pesquisador_envia_pdf_a_entrega_vai_para_aprovacao_e_o_arquivo_volta_igual()
    {
        using var rafael = await ComoAsync("rafael");
        var pdf = Pdf("Base de dados de ciclos");

        var resposta = await EnviarAsync(rafael, "bat-e4", pdf, "Ciclos de carga – lote 1.pdf");

        Esperado(HttpStatusCode.Created, resposta);
        var entrega = await ClienteRotta.JsonAsync(resposta);
        Contrato.Valida("Entrega", entrega);
        Assert.Equal("Aguardando aprovação", entrega.GetProperty("estado").GetString());
        var nova = entrega.GetProperty("evidencias").EnumerateArray().Last();
        Assert.Equal("Ciclos de carga – lote 1.pdf", nova.GetProperty("nomeArquivo").GetString());
        Assert.Equal("Relatório revisado", nova.GetProperty("descricao").GetString());
        Assert.Equal("rafael", nova.GetProperty("enviadaPor").GetString());

        // Download pela API: mesmo conteúdo, inline, nome com acento, nosniff, sem cache compartilhado.
        var download = await rafael.Http.GetAsync($"/api/evidencias/{nova.GetProperty("id").GetString()}/arquivo");
        Esperado(HttpStatusCode.OK, download);
        Assert.Equal(pdf, await download.Content.ReadAsByteArrayAsync());
        Assert.Equal("application/pdf", download.Content.Headers.ContentType?.MediaType);
        Assert.Equal("inline", download.Content.Headers.ContentDisposition?.DispositionType);
        Assert.Equal("Ciclos de carga – lote 1.pdf", download.Content.Headers.ContentDisposition?.FileNameStar);
        Assert.Equal("nosniff", download.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Contains("no-store", download.Headers.CacheControl?.ToString());
    }

    [Fact]
    public async Task Arquivo_fica_no_armazenamento_com_nome_gerado_pelo_servidor()
    {
        using var rafael = await ComoAsync("rafael");
        Esperado(HttpStatusCode.Created, await EnviarAsync(rafael, "bat-e6", Pdf(), "../../segredo.pdf"));

        await using var db = fabrica.Contexto(new Como(null, null, null));
        var evidencia = await db.Evidencias.IgnoreQueryFilters().SingleAsync(e => e.EntregaId == "bat-e6");

        Assert.Equal("segredo.pdf", evidencia.NomeArquivo);                      // sem pastas
        Assert.Matches("^[a-f0-9]{32}$", evidencia.ChaveArmazenamento!);           // nome gerado
        Assert.True(File.Exists(Path.Combine(fabrica.PastaArmazenamento, evidencia.ChaveArmazenamento!)));
        Assert.False(File.Exists(Path.Combine(fabrica.PastaArmazenamento, "segredo.pdf")));
    }

    [Fact]
    public async Task Envio_em_entrega_devolvida_volta_para_aprovacao()
    {
        using var rafael = await ComoAsync("rafael");

        Esperado(HttpStatusCode.Created, await EnviarAsync(rafael, "bat-e3", Pdf(), "Diagrama de aterramento.pdf"));

        Assert.Equal("Aguardando aprovação", await EstadoNoBancoAsync("bat-e3"));
    }

    [Theory]
    [InlineData("sol-e1", "plano.docx", "word/document.xml")]
    [InlineData("sol-e2", "planilha.xlsx", "xl/workbook.xml")]
    public async Task Aceita_docx_e_xlsx_pela_estrutura_interna(string entregaId, string nome, string parte)
    {
        using var rafael = await ComoAsync("rafael");

        Esperado(HttpStatusCode.Created, await EnviarAsync(rafael, entregaId, Office(parte), nome));
    }

    [Theory]
    [InlineData("sol-e3", "foto.png", true)]
    [InlineData("sol-e4", "foto.JPEG", false)]
    public async Task Aceita_png_e_jpg(string entregaId, string nome, bool png)
    {
        using var rafael = await ComoAsync("rafael");

        Esperado(HttpStatusCode.Created, await EnviarAsync(rafael, entregaId, png ? Png() : Jpg(), nome));
    }

    [Fact]
    public async Task Envio_grava_o_evento_de_auditoria()
    {
        using var rafael = await ComoAsync("rafael");
        Esperado(HttpStatusCode.Created, await EnviarAsync(rafael, "bat-e8", Pdf(), "relatorio-final.pdf"));

        await using var db = fabrica.Contexto(new Como(null, null, null));
        var evento = await db.EventosAuditoria.IgnoreQueryFilters().SingleAsync(e => e.EntregaId == "bat-e8");
        Assert.Equal("evidencia.enviada", evento.Tipo);
        Assert.Equal("Rafael enviou \"Relatório final e transferência\" para aprovação", evento.Texto);
    }

    // ── Tamanho e tipo ───────────────────────────────────────────────────────────────────

    [Theory]
    [InlineData(20 * MB + 1)]   // passa do limite da regra
    [InlineData(25 * MB)]       // passa também do limite do corpo
    public async Task Arquivo_acima_de_20_MB_responde_413_e_nada_muda(int tamanho)
    {
        using var rafael = await ComoAsync("rafael");

        var resposta = await EnviarAsync(rafael, "bat-e7", Grande(tamanho), "grande.pdf");

        Esperado(HttpStatusCode.RequestEntityTooLarge, resposta);
        Assert.Equal("Não foi possível enviar o arquivo. Ele precisa ter até 20 MB.", await ClienteRotta.MensagemAsync(resposta));
        Assert.Equal("Planejada", await EstadoNoBancoAsync("bat-e7"));
    }

    [Fact]
    public async Task Arquivo_de_exatamente_20_MB_e_aceito()
    {
        using var rafael = await ComoAsync("rafael");

        Esperado(HttpStatusCode.Created, await EnviarAsync(rafael, "sol-e5", Grande(20 * MB), "limite.pdf"));
    }

    [Theory]
    [InlineData("texto qualquer, não é PDF", "falso.pdf")]       // extensão certa, conteúdo errado
    [InlineData(null, "imagem.pdf")]                               // PNG chamado de .pdf
    [InlineData("%PDF-1.4 pdf com nome de imagem", "foto.png")]  // PDF chamado de .png
    [InlineData("MZ executável", "programa.exe")]                 // fora da lista
    [InlineData("PK\u0003\u0004 zip qualquer", "pacote.docx")]   // ZIP que não é DOCX
    public async Task Tipo_e_conferido_pelo_conteudo_nao_so_pela_extensao(string? conteudo, string nome)
    {
        using var rafael = await ComoAsync("rafael");
        var bytes = conteudo is null ? Png() : Encoding.Latin1.GetBytes(conteudo);

        var resposta = await EnviarAsync(rafael, "bat-e7", bytes, nome);

        Esperado(HttpStatusCode.UnsupportedMediaType, resposta);
        Assert.Equal("Não foi possível enviar o arquivo. Envie PDF, PNG, JPG, DOCX ou XLSX.", await ClienteRotta.MensagemAsync(resposta));
        Assert.Equal("Planejada", await EstadoNoBancoAsync("bat-e7"));
    }

    [Theory]
    [InlineData("")]
    [InlineData(null)]
    public async Task Sem_descricao_responde_422(string? descricao)
    {
        using var rafael = await ComoAsync("rafael");

        Esperado(HttpStatusCode.UnprocessableEntity, await EnviarAsync(rafael, "bat-e7", Pdf(), "a.pdf", descricao));
    }

    [Fact]
    public async Task Sem_arquivo_responde_422()
    {
        using var rafael = await ComoAsync("rafael");

        var resposta = await EnviarAsync(rafael, "bat-e7", null, "");

        Esperado(HttpStatusCode.UnprocessableEntity, resposta);
        Assert.Equal("Selecione um arquivo para enviar.", await ClienteRotta.MensagemAsync(resposta));
    }

    // ── Quem pode ────────────────────────────────────────────────────────────────────────

    [Theory]
    [InlineData("carlos")]
    [InlineData("marina")]
    public async Task Quem_nao_e_pesquisador_recebe_403(string pessoa)
    {
        using var cliente = await ComoAsync(pessoa);

        var resposta = await EnviarAsync(cliente, "bat-e7", Pdf(), "a.pdf");

        Esperado(HttpStatusCode.Forbidden, resposta);
        Assert.Equal("Planejada", await EstadoNoBancoAsync("bat-e7"));
    }

    [Theory]
    [InlineData("julia", "sol-e6")]  // pesquisadora fora do projeto de soldas
    [InlineData("helena", "bat-e7")] // empresa de outro projeto
    public async Task Quem_nao_enxerga_o_projeto_recebe_404_no_envio(string pessoa, string entregaId)
    {
        using var cliente = await ComoAsync(pessoa);

        Esperado(HttpStatusCode.NotFound, await EnviarAsync(cliente, entregaId, Pdf(), "a.pdf"));
    }

    [Fact]
    public async Task Entrega_aguardando_aprovacao_responde_409()
    {
        using var julia = await ComoAsync("julia");

        var resposta = await EnviarAsync(julia, "bat-e2", Pdf(), "a.pdf");

        Esperado(HttpStatusCode.Conflict, resposta);
        Assert.Equal("Esta entrega já foi enviada para aprovação. Atualize a página para ver o estado atual.", await ClienteRotta.MensagemAsync(resposta));
    }

    [Fact]
    public async Task Envio_sem_token_antiforgery_responde_400()
    {
        using var rafael = await ComoAsync("rafael");

        Esperado(HttpStatusCode.BadRequest, await EnviarAsync(rafael, "bat-e7", Pdf(), "a.pdf", comToken: false));
        Assert.Equal("Planejada", await EstadoNoBancoAsync("bat-e7"));
    }

    [Fact]
    public async Task Sem_sessao_envio_e_download_respondem_401()
    {
        using var anonimo = fabrica.NovoCliente();
        await anonimo.BuscarTokenAsync();

        Esperado(HttpStatusCode.Unauthorized, await EnviarAsync(anonimo, "bat-e7", Pdf(), "a.pdf"));
        Esperado(HttpStatusCode.Unauthorized, await anonimo.Http.GetAsync("/api/evidencias/ev1/arquivo"));
    }

    // ── Download ─────────────────────────────────────────────────────────────────────────

    [Theory]
    [InlineData("helena", "ev1")] // empresa de outro projeto
    [InlineData("rafael", "ev5")] // pesquisador fora do projeto de corrosão
    [InlineData("helena", "nao-existe")]
    public async Task Quem_nao_enxerga_o_projeto_recebe_404_no_download(string pessoa, string evidenciaId)
    {
        using var cliente = await ComoAsync(pessoa);

        var resposta = await cliente.Http.GetAsync($"/api/evidencias/{evidenciaId}/arquivo");

        Esperado(HttpStatusCode.NotFound, resposta);
        Assert.Equal("Você não tem acesso a este arquivo ou ele não existe.", await ClienteRotta.MensagemAsync(resposta));
    }

    [Fact]
    public async Task Evidencia_do_seed_abre_um_pdf_ficticio()
    {
        using var carlos = await ComoAsync("carlos");

        var resposta = await carlos.Http.GetAsync("/api/evidencias/ev1/arquivo");

        Esperado(HttpStatusCode.OK, resposta);
        var bytes = await resposta.Content.ReadAsByteArrayAsync();
        Assert.StartsWith("%PDF-1.4", Encoding.Latin1.GetString(bytes));
        Assert.Contains("Documento fictício", Encoding.Latin1.GetString(bytes));
        Assert.Equal("Especificação de requisitos v1.pdf", resposta.Content.Headers.ContentDisposition?.FileNameStar);
    }
}
