using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Rotta.Application.Abstracoes;
using Rotta.Application.Comum;
using Rotta.Application.Convites;
using Rotta.Domain.Comum;
using Rotta.Domain.Organizacoes;
using Rotta.Infrastructure.Dados;
using Rotta.Infrastructure.Identidade;

namespace Rotta.Infrastructure.Gestao;

public sealed class ServicoConvites(RottaDbContext db, UserManager<ContaUsuario> contas, IRelogio relogio) : IServicoConvites
{
    private const int NomeMaximo = 200;
    private const int SenhaMinima = 8;
    private const int SenhaMaxima = 128;

    public async Task<AceiteDto?> AceitarAsync(AceitePedido pedido, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(pedido.Token)) return null;

        // Rota anônima: ninguém logado, então a busca ignora o filtro de convites de propósito.
        // O token é a credencial; só o hash dele está no banco.
        var hash = TokenConvite.Hash(pedido.Token.Trim());
        var convite = await db.Convites.IgnoreQueryFilters().FirstOrDefaultAsync(c => c.TokenHash == hash, ct);
        if (convite is null) return null;

        // Estado antes dos dados: convite usado ou vencido é 409, preencha a pessoa o que for.
        convite.Aceitar(relogio.Agora);

        var nome = (pedido.Nome ?? "").Trim();
        if (nome.Length < 3) throw new DadoInvalidoException("Informe o seu nome completo.");
        if (nome.Length > NomeMaximo) throw new DadoInvalidoException($"Use até {NomeMaximo} caracteres no nome.");
        var cargo = (pedido.Cargo ?? "").Trim();
        if (cargo.Length < 2) throw new DadoInvalidoException("Informe o seu cargo.");
        if (cargo.Length > NomeMaximo) throw new DadoInvalidoException($"Use até {NomeMaximo} caracteres no cargo.");
        var senha = pedido.Senha ?? "";
        if (senha.Length < SenhaMinima) throw new DadoInvalidoException($"Use uma senha com pelo menos {SenhaMinima} caracteres.");
        if (senha.Length > SenhaMaxima) throw new DadoInvalidoException($"Use uma senha com até {SenhaMaxima} caracteres.");

        if (await db.Usuarios.AnyAsync(u => u.Email == convite.Email, ct))
            throw new RegraVioladaException("Esse e-mail já tem conta. Entre com o seu e-mail e senha.");

        // Representante entra na empresa; gestão e pesquisa, no instituto.
        var organizacao = await db.Organizacoes.SingleAsync(o => o.Id == (convite.EmpresaId ?? convite.InstitutoId), ct);
        var usuario = new Usuario(Ids.Novo(), nome, convite.Email);
        usuario.Vincular(organizacao, convite.Papel, cargo);
        db.Usuarios.Add(usuario);

        // O UserManager grava tudo num SaveChanges só: pessoa, vínculo, conta e convite usado.
        // Se dois aceites chegam juntos, o índice único do e-mail barra o segundo.
        var conta = new ContaUsuario { Id = usuario.Id, UserName = usuario.Email, Email = usuario.Email, EmailConfirmed = true };
        IdentityResult resultado;
        try
        {
            resultado = await contas.CreateAsync(conta, senha);
        }
        catch (DbUpdateException)
        {
            throw new RegraVioladaException("Este convite já foi usado. Entre com o seu e-mail e senha.");
        }
        if (!resultado.Succeeded)
        {
            if (resultado.Errors.Any(e => e.Code is "DuplicateEmail" or "DuplicateUserName"))
                throw new RegraVioladaException("Esse e-mail já tem conta. Entre com o seu e-mail e senha.");
            throw new DadoInvalidoException("Não foi possível criar a conta com esses dados. Confira a senha e tente de novo.");
        }

        return new AceiteDto(usuario.Email);
    }
}
