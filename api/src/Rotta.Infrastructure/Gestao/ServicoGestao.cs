using System.Globalization;
using System.Net.Mail;
using Microsoft.EntityFrameworkCore;
using Rotta.Application.Abstracoes;
using Rotta.Application.Comum;
using Rotta.Application.Gestao;
using Rotta.Application.Leitura;
using Rotta.Domain.Comum;
using Rotta.Domain.Organizacoes;
using Rotta.Domain.Projetos;
using Rotta.Infrastructure.Consultas;
using Rotta.Infrastructure.Dados;

namespace Rotta.Infrastructure.Gestao;

/// <summary>
/// Gestão do instituto (#61). As regras de dado repetem as do assistente do front
/// (src/features/projetos/NovoProjeto.tsx), mas valem aqui: o servidor é a fonte da verdade.
/// </summary>
public sealed class ServicoGestao(
    RottaDbContext db,
    IContextoUsuario contexto,
    IRelogio relogio,
    IConsultas consultas) : IServicoGestao
{
    private const string MensagemConviteRepetido = "Esse e-mail já é de um membro ou já tem convite pendente.";

    private static readonly IReadOnlyDictionary<string, Financiador> Modelos = new Dictionary<string, Financiador>
    {
        ["EMBRAPII"] = Financiador.EMBRAPII,
        ["Genérico"] = Financiador.Generico,
    };

    // ── Projeto ──────────────────────────────────────────────────────────────────────────

    public async Task<ProjetoDetalheDto> CriarProjetoAsync(NovoProjetoPedido pedido, CancellationToken ct)
    {
        var instituto = ExigirGestao("Só a gestão do PMO cria projetos.");

        if (pedido.Modelo is null || !Modelos.TryGetValue(pedido.Modelo, out var financiador))
            throw new DadoInvalidoException("Escolha o modelo do projeto: EMBRAPII ou Genérico.");
        var nome = Texto(pedido.Nome, 3, IServicoGestao.NomeMaximo, "Dê um nome com pelo menos 3 letras.");
        var inicio = Data(pedido.Inicio, "Informe a data de início.");
        var fim = Data(pedido.Fim, "Informe a data de fim.");
        if (fim < inicio) throw new DadoInvalidoException("O fim precisa ser depois do início.");
        var prestacao = Data(pedido.ProximaPrestacaoContas, "Informe a data da próxima prestação de contas.");
        if (prestacao < inicio) throw new DadoInvalidoException("A prestação de contas não pode ser antes do início.");
        var trlAtual = Trl(pedido.TrlAtual);
        var trlMeta = Trl(pedido.TrlMeta);
        if (trlMeta < trlAtual) throw new DadoInvalidoException("A meta não pode ser menor que o TRL atual.");

        var marcos = pedido.Marcos ?? [];
        if (marcos.Count == 0) throw new DadoInvalidoException("Inclua ao menos um marco.");
        if (marcos.Count > IServicoGestao.MarcosMaximo)
            throw new DadoInvalidoException($"Inclua no máximo {IServicoGestao.MarcosMaximo} marcos.");
        var marcosValidos = new List<(string Titulo, DateOnly Prazo)>();
        foreach (var (marco, i) in marcos.Select((m, i) => (m, i + 1)))
        {
            var titulo = Texto(marco?.Titulo, 3, IServicoGestao.NomeMaximo, $"Descreva o marco {i} em poucas palavras.");
            var prazo = Data(marco?.Prazo, $"Informe o prazo do marco {i}.");
            if (prazo < inicio || prazo > fim) throw new DadoInvalidoException($"O prazo do marco {i} precisa estar dentro do período do projeto.");
            if (marcosValidos.Count > 0 && prazo < marcosValidos[^1].Prazo)
                throw new DadoInvalidoException($"O prazo do marco {i} não pode ser antes do marco {i - 1}.");
            marcosValidos.Add((titulo, prazo));
        }

        var empresaNome = Texto(pedido.EmpresaNome, 2, IServicoGestao.NomeMaximo, "Informe a empresa parceira.");
        var emailConvite = Email(pedido.EmailConvite, "Informe o e-mail do representante, como nome@empresa.com.br.");

        // Empresa parceira: a que já existe com o mesmo nome (sem diferenciar maiúsculas) ou uma nova.
        var empresas = await db.Organizacoes.Where(o => o.Tipo == TipoOrganizacao.Empresa).ToListAsync(ct);
        var empresa = empresas.FirstOrDefault(e => string.Equals(e.Nome.Trim(), empresaNome, StringComparison.CurrentCultureIgnoreCase));
        if (empresa is null)
        {
            empresa = new Organizacao(Ids.Novo(), empresaNome, TipoOrganizacao.Empresa);
            db.Organizacoes.Add(empresa);
        }

        var projeto = new Projeto(Ids.Novo(), instituto, empresa.Id, nome, financiador, StatusProjeto.Planejado,
            inicio, fim, trlAtual, trlMeta, prestacao);
        projeto.AdicionarParticipante(contexto.UsuarioId!);
        foreach (var (titulo, prazo) in marcosValidos) projeto.AdicionarMarco(Ids.Novo(), titulo, prazo);
        db.Projetos.Add(projeto);

        // O representante recebe convite, a não ser que já tenha conta (um representante desta
        // empresa já enxerga o projeto) ou convite pendente.
        if (!await EmailOcupadoAsync(emailConvite, instituto, ct))
            db.Convites.Add(new Convite(Ids.Novo(), instituto, emailConvite, Papel.RepresentanteEmpresa, empresa.Id, contexto.UsuarioId!, relogio.Agora));

        await db.SaveChangesAsync(ct);
        return (await consultas.ProjetoAsync(projeto.Id, ct))!;
    }

    // ── Entrega ──────────────────────────────────────────────────────────────────────────

    public async Task<EntregaDto?> CriarEntregaAsync(string projetoId, NovaEntregaPedido pedido, CancellationToken ct)
    {
        var instituto = ExigirGestao("Só a gestão do PMO cadastra entregas.");

        // O filtro de visibilidade limita aos projetos do instituto de quem cria.
        var projeto = await db.Projetos.Include(p => p.Participacoes).Include(p => p.Marcos)
            .FirstOrDefaultAsync(p => p.Id == projetoId, ct);
        if (projeto is null) return null;

        var marco = projeto.Marcos.FirstOrDefault(m => m.Id == pedido.MarcoId)
                    ?? throw new DadoInvalidoException("Escolha um marco deste projeto.");
        var titulo = Texto(pedido.Titulo, 3, IServicoGestao.NomeMaximo, "Dê um título com pelo menos 3 letras.");
        var descricao = (pedido.Descricao ?? "").Trim();
        if (descricao.Length > IServicoGestao.TextoMaximo)
            throw new DadoInvalidoException($"Escreva uma descrição de até {IServicoGestao.TextoMaximo:N0} caracteres.".Replace(',', '.'));
        var prazo = Data(pedido.Prazo, "Informe o prazo da entrega.");
        if (prazo < projeto.Inicio || prazo > projeto.Fim)
            throw new DadoInvalidoException($"Use uma data entre {DataBr(projeto.Inicio)} e {DataBr(projeto.Fim)}.");

        var responsavel = pedido.ResponsavelId ?? "";
        var ehPesquisador = await db.Vinculos.AnyAsync(v =>
            v.UsuarioId == responsavel && v.OrganizacaoId == instituto && v.Papel == Papel.Pesquisador, ct);
        if (!ehPesquisador) throw new DadoInvalidoException("Escolha um pesquisador do instituto como responsável.");

        var entrega = new Entrega(Ids.Novo(), projeto.Id, marco.Id, titulo, descricao, responsavel, prazo);
        db.Entregas.Add(entrega);
        projeto.AdicionarParticipante(responsavel); // passa a enxergar o projeto

        await db.SaveChangesAsync(ct);
        return await consultas.EntregaAsync(entrega.Id, ct);
    }

    // ── Organização ──────────────────────────────────────────────────────────────────────

    public async Task<OrganizacaoDto> OrganizacaoAsync(CancellationToken ct)
    {
        var instituto = ExigirGestao("Só a gestão do PMO vê a organização.");

        var projetos = await db.Projetos.AsNoTracking().Include(p => p.Participacoes).ToListAsync(ct);
        var empresas = projetos.Select(p => p.EmpresaId).ToHashSet();

        // Do instituto, todos; das empresas parceiras, só quem a representa.
        var vinculos = await db.Vinculos.AsNoTracking().Include(v => v.Organizacao)
            .Where(v => v.OrganizacaoId == instituto
                        || (empresas.Contains(v.OrganizacaoId) && v.Papel == Papel.RepresentanteEmpresa))
            .ToListAsync(ct);
        var ids = vinculos.Select(v => v.UsuarioId).ToHashSet();
        var usuarios = await db.Usuarios.AsNoTracking().Where(u => ids.Contains(u.Id)).ToDictionaryAsync(u => u.Id, ct);

        int ProjetosDe(Vinculo v) => v.Papel switch
        {
            Papel.GestorPMO => projetos.Count,
            Papel.Pesquisador => projetos.Count(p => p.Participacoes.Any(x => x.UsuarioId == v.UsuarioId)),
            _ => projetos.Count(p => p.EmpresaId == v.OrganizacaoId),
        };

        var membros = vinculos
            .GroupBy(v => v.UsuarioId)
            .Select(g => g.OrderBy(v => v.OrganizacaoId == instituto ? 0 : 1).ThenBy(v => v.OrganizacaoId).First())
            .Select(v =>
            {
                var p = Mapeamento.Pessoa(usuarios[v.UsuarioId], v);
                return new MembroDto(p.Id, p.Email, p.Nome, p.Cargo, p.Papel, p.Organizacao, p.EmpresaId, ProjetosDe(v));
            })
            .OrderBy(m => m.Nome, StringComparer.Create(CultureInfo.InvariantCulture, ignoreCase: true))
            .ToList();

        var agora = relogio.Agora;
        var convites = await db.Convites.AsNoTracking()
            .Where(c => c.AceitoEm == null && c.ExpiraEm > agora)
            .OrderByDescending(c => c.EnviadoEm).ThenBy(c => c.Email)
            .ToListAsync(ct);
        var nomesEmpresas = await NomesAsync(convites.Select(c => c.EmpresaId), ct);

        return new OrganizacaoDto(membros, convites.Select(c => ConviteDe(c, nomesEmpresas)).ToList());
    }

    // ── Convites ─────────────────────────────────────────────────────────────────────────

    public async Task<(ConviteDto Convite, LinkConviteDto Link)> ConvidarAsync(NovoConvitePedido pedido, CancellationToken ct)
    {
        var instituto = ExigirGestao("Só a gestão do PMO convida pessoas.");

        var email = Email(pedido.Email, "Informe um e-mail válido, como nome@empresa.com.br.");
        var papel = Rotulos.Papel.FirstOrDefault(r => r.Value == pedido.Papel).Key;
        if (pedido.Papel is null || Rotulos.Papel[papel] != pedido.Papel)
            throw new DadoInvalidoException("Escolha o papel: Gestor do PMO, Pesquisador ou Representante da empresa.");

        string? empresaId = null;
        if (papel == Papel.RepresentanteEmpresa)
        {
            var existe = await db.Organizacoes.AnyAsync(o => o.Id == pedido.EmpresaId && o.Tipo == TipoOrganizacao.Empresa, ct);
            if (!existe) throw new DadoInvalidoException("Escolha a empresa que a pessoa representa.");
            empresaId = pedido.EmpresaId;
        }

        if (await EmailOcupadoAsync(email, instituto, ct)) throw new RegraVioladaException(MensagemConviteRepetido);

        var convite = new Convite(Ids.Novo(), instituto, email, papel, empresaId, contexto.UsuarioId!, relogio.Agora);
        var token = TokenConvite.Novo();
        convite.DefinirToken(TokenConvite.Hash(token), relogio.Agora);
        db.Convites.Add(convite);
        await db.SaveChangesAsync(ct);

        var nomes = await NomesAsync([empresaId], ct);
        return (ConviteDe(convite, nomes), new LinkConviteDto(token, Momento(convite.ExpiraEm)));
    }

    public async Task<LinkConviteDto?> GerarLinkAsync(string conviteId, CancellationToken ct)
    {
        ExigirGestao("Só a gestão do PMO gera links de convite.");

        // O filtro de convites limita à gestão do instituto que convidou.
        var convite = await db.Convites.FirstOrDefaultAsync(c => c.Id == conviteId, ct);
        if (convite is null || !convite.Pendente(relogio.Agora)) return null;

        var token = TokenConvite.Novo();
        convite.DefinirToken(TokenConvite.Hash(token), relogio.Agora);
        await db.SaveChangesAsync(ct);
        return new LinkConviteDto(token, Momento(convite.ExpiraEm));
    }

    // ── Apoio ────────────────────────────────────────────────────────────────────────────

    /// <summary>Instituto de quem pede, se for a gestão. Outro papel: 403.</summary>
    private string ExigirGestao(string mensagem) =>
        contexto.Papel == Papel.GestorPMO && contexto.OrganizacaoId is { } instituto
            ? instituto
            : throw new SemPermissaoException(mensagem);

    /// <summary>Já tem conta (de qualquer organização) ou convite pendente neste instituto.</summary>
    private async Task<bool> EmailOcupadoAsync(string email, string instituto, CancellationToken ct)
    {
        var agora = relogio.Agora;
        return await db.Usuarios.AnyAsync(u => u.Email == email, ct)
               || await db.Convites.IgnoreQueryFilters().AnyAsync(c =>
                   c.InstitutoId == instituto && c.Email == email && c.AceitoEm == null && c.ExpiraEm > agora, ct);
    }

    private async Task<Dictionary<string, string>> NomesAsync(IEnumerable<string?> ids, CancellationToken ct)
    {
        var lista = ids.OfType<string>().Distinct().ToList();
        return lista.Count == 0
            ? []
            : await db.Organizacoes.Where(o => lista.Contains(o.Id)).ToDictionaryAsync(o => o.Id, o => o.Nome, ct);
    }

    private static ConviteDto ConviteDe(Convite c, IReadOnlyDictionary<string, string> empresas) => new(
        c.Id,
        c.Email,
        Rotulos.Papel[c.Papel],
        c.EmpresaId is { } id ? empresas.GetValueOrDefault(id) : null,
        Mapeamento.Dia(c.EnviadoEm),
        Mapeamento.Dia(c.ExpiraEm));

    private static string Momento(DateTimeOffset momento) => Mapeamento.Dia(momento);

    private static string Texto(string? valor, int minimo, int maximo, string mensagem)
    {
        var limpo = (valor ?? "").Trim();
        if (limpo.Length < minimo) throw new DadoInvalidoException(mensagem);
        if (limpo.Length > maximo) throw new DadoInvalidoException($"Use até {maximo} caracteres.");
        return limpo;
    }

    private static DateOnly Data(string? valor, string mensagemVazio)
    {
        if (string.IsNullOrWhiteSpace(valor)) throw new DadoInvalidoException(mensagemVazio);
        return DateOnly.TryParseExact(valor, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var data)
            ? data
            : throw new DadoInvalidoException("Informe as datas no formato AAAA-MM-DD.");
    }

    private static string DataBr(DateOnly data) => data.ToString("dd/MM/yyyy", CultureInfo.InvariantCulture);

    private static int Trl(int? valor) =>
        valor is >= 1 and <= 9 ? valor.Value : throw new DadoInvalidoException("Use TRL de 1 a 9.");

    internal static string Email(string? valor, string mensagem)
    {
        var limpo = (valor ?? "").Trim().ToLowerInvariant();
        var valido = limpo.Length is > 0 and <= 254
                     && MailAddress.TryCreate(limpo, out var endereco)
                     && endereco.Address == limpo
                     && endereco.Host.Contains('.');
        return valido ? limpo : throw new DadoInvalidoException(mensagem);
    }
}
