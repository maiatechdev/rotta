using Rotta.Domain.Comum;
using Rotta.Domain.Organizacoes;
using Rotta.Domain.Projetos;

namespace Rotta.Domain.Tests;

public class ConviteEProjetoTests
{
    private static readonly DateTimeOffset Agora = new(2026, 12, 1, 15, 0, 0, TimeSpan.Zero);

    [Fact]
    public void Convite_expira_em_sete_dias()
    {
        var convite = new Convite("c1", "ict", " Nova@Empresa.Exemplo ", Papel.Pesquisador, null, "marina", Agora);

        Assert.Equal("nova@empresa.exemplo", convite.Email);
        Assert.True(convite.Pendente(Agora.AddDays(6)));
        Assert.False(convite.Pendente(Agora.AddDays(7)));
    }

    [Fact]
    public void Convite_de_representante_exige_empresa() =>
        Assert.Throws<RegraVioladaException>(() => new Convite("c1", "ict", "a@b.c", Papel.RepresentanteEmpresa, null, "marina", Agora));

    [Fact]
    public void Projeto_recusa_trl_meta_menor_que_a_atual() =>
        Assert.Throws<RegraVioladaException>(() => new Projeto("p", "ict", "emp", "Nome", Financiador.EMBRAPII, StatusProjeto.Planejado,
            new DateOnly(2027, 1, 1), new DateOnly(2027, 12, 1), 5, 3, new DateOnly(2027, 6, 30)));

    [Fact]
    public void Marcos_recebem_ordem_sequencial()
    {
        var projeto = new Projeto("p", "ict", "emp", "Nome", Financiador.EMBRAPII, StatusProjeto.Planejado,
            new DateOnly(2027, 1, 1), new DateOnly(2027, 12, 1), 3, 6, new DateOnly(2027, 6, 30));

        projeto.AdicionarMarco("m1", "Primeiro", new DateOnly(2027, 3, 1));
        var segundo = projeto.AdicionarMarco("m2", "Segundo", new DateOnly(2027, 6, 1));

        Assert.Equal(2, segundo.Ordem);
    }
}
