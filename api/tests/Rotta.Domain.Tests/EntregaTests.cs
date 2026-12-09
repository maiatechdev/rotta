using Rotta.Domain.Comum;
using Rotta.Domain.Projetos;

namespace Rotta.Domain.Tests;

public class EntregaTests
{
    private static readonly DateTimeOffset Agora = new(2026, 12, 1, 15, 0, 0, TimeSpan.Zero);

    private static Entrega NoEstado(EstadoEntrega estado, DateOnly? prazo = null)
    {
        var entrega = new Entrega("e1", "p1", "m1", "Plano de ensaios", "", "rafael", prazo ?? new DateOnly(2026, 12, 10));
        entrega.DefinirEstadoDoSeed(estado);
        return entrega;
    }

    private static Evidencia EvidenciaDe(Entrega entrega) =>
        new("ev1", entrega.Id, "plano.pdf", "application/pdf", 1024, "chave", "Plano revisado", "rafael", Agora);


    [Theory]
    [InlineData(EstadoEntrega.Planejada)]
    [InlineData(EstadoEntrega.EmExecucao)]
    [InlineData(EstadoEntrega.Devolvida)]
    public void Evidencia_em_estado_permitido_manda_para_aprovacao(EstadoEntrega estado)
    {
        var entrega = NoEstado(estado);

        entrega.RegistrarEvidencia(EvidenciaDe(entrega));

        Assert.Equal(EstadoEntrega.AguardandoAprovacao, entrega.Estado);
        Assert.Single(entrega.Evidencias);
    }

    [Theory]
    [InlineData(EstadoEntrega.AguardandoAprovacao)]
    [InlineData(EstadoEntrega.Aprovada)]
    public void Evidencia_em_estado_proibido_e_recusada_sem_mudar_nada(EstadoEntrega estado)
    {
        var entrega = NoEstado(estado);

        Assert.Throws<RegraVioladaException>(() => entrega.RegistrarEvidencia(EvidenciaDe(entrega)));
        Assert.Equal(estado, entrega.Estado);
        Assert.Empty(entrega.Evidencias);
    }

    [Fact]
    public void Aprovar_quando_aguardando_aprova_e_registra_a_decisao()
    {
        var entrega = NoEstado(EstadoEntrega.AguardandoAprovacao);

        entrega.Aprovar("d1", "carlos", Agora);

        Assert.Equal(EstadoEntrega.Aprovada, entrega.Estado);
        Assert.Equal("carlos", entrega.DecisaoVigente?.PorId);
        Assert.Equal(TipoDecisao.Aprovada, entrega.DecisaoVigente?.Tipo);
    }

    [Fact]
    public void Devolver_com_motivo_devolve_e_guarda_o_motivo()
    {
        var entrega = NoEstado(EstadoEntrega.AguardandoAprovacao);

        entrega.Devolver("d1", "carlos", "  Falta o diagrama de aterramento.  ", Agora);

        Assert.Equal(EstadoEntrega.Devolvida, entrega.Estado);
        Assert.Equal("Falta o diagrama de aterramento.", entrega.DecisaoVigente?.Motivo);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Devolver_sem_motivo_e_recusado(string motivo)
    {
        var entrega = NoEstado(EstadoEntrega.AguardandoAprovacao);

        var erro = Assert.Throws<RegraVioladaException>(() => entrega.Devolver("d1", "carlos", motivo, Agora));
        Assert.Equal("Escreva o que precisa mudar para devolver a entrega.", erro.Message);
        Assert.Equal(EstadoEntrega.AguardandoAprovacao, entrega.Estado);
        Assert.Empty(entrega.Decisoes);
    }

    [Theory]
    [InlineData(EstadoEntrega.Planejada)]
    [InlineData(EstadoEntrega.EmExecucao)]
    [InlineData(EstadoEntrega.Devolvida)]
    [InlineData(EstadoEntrega.Aprovada)]
    public void Decidir_fora_de_aguardando_e_recusado(EstadoEntrega estado)
    {
        var entrega = NoEstado(estado);

        Assert.Throws<RegraVioladaException>(() => entrega.Aprovar("d1", "carlos", Agora));
        Assert.Throws<RegraVioladaException>(() => entrega.Devolver("d2", "carlos", "Motivo", Agora));
        Assert.Equal(estado, entrega.Estado);
    }

    [Theory]
    [InlineData(EstadoEntrega.Planejada)]
    [InlineData(EstadoEntrega.Devolvida)]
    public void Iniciar_vai_para_em_execucao(EstadoEntrega estado)
    {
        var entrega = NoEstado(estado);

        entrega.Iniciar();

        Assert.Equal(EstadoEntrega.EmExecucao, entrega.Estado);
    }

    [Theory]
    [InlineData(EstadoEntrega.EmExecucao)]
    [InlineData(EstadoEntrega.AguardandoAprovacao)]
    [InlineData(EstadoEntrega.Aprovada)]
    public void Iniciar_em_outro_estado_e_recusado(EstadoEntrega estado)
    {
        var entrega = NoEstado(estado);

        Assert.Throws<RegraVioladaException>(entrega.Iniciar);
        Assert.Equal(estado, entrega.Estado);
    }

    [Fact]
    public void Ciclo_completo_com_devolucao()
    {
        var entrega = NoEstado(EstadoEntrega.Planejada);

        entrega.RegistrarEvidencia(EvidenciaDe(entrega));
        entrega.Devolver("d1", "carlos", "Faltou o diagrama.", Agora);
        entrega.RegistrarEvidencia(new Evidencia("ev2", entrega.Id, "diagrama.pdf", "application/pdf", 10, "c2", "Diagrama", "rafael", Agora.AddDays(1)));
        entrega.Aprovar("d2", "carlos", Agora.AddDays(2));

        Assert.Equal(EstadoEntrega.Aprovada, entrega.Estado);
        Assert.Equal("d2", entrega.DecisaoVigente?.Id);
        Assert.Equal(2, entrega.Evidencias.Count);
    }

    [Theory]
    [InlineData(EstadoEntrega.Planejada, true)]
    [InlineData(EstadoEntrega.EmExecucao, true)]
    [InlineData(EstadoEntrega.AguardandoAprovacao, true)]
    [InlineData(EstadoEntrega.Devolvida, true)]
    [InlineData(EstadoEntrega.Aprovada, false)]
    public void Atrasada_e_prazo_vencido_sem_aprovacao(EstadoEntrega estado, bool atrasada)
    {
        var entrega = NoEstado(estado, prazo: new DateOnly(2026, 11, 27));

        Assert.Equal(atrasada, entrega.EstaAtrasada(new DateOnly(2026, 12, 1)));
    }

    [Fact]
    public void No_dia_do_prazo_ainda_nao_esta_atrasada()
    {
        var entrega = NoEstado(EstadoEntrega.EmExecucao, prazo: new DateOnly(2026, 12, 1));

        Assert.False(entrega.EstaAtrasada(new DateOnly(2026, 12, 1)));
        Assert.True(entrega.EstaAtrasada(new DateOnly(2026, 12, 2)));
    }

    [Fact]
    public void Comentario_vazio_e_recusado()
    {
        var entrega = NoEstado(EstadoEntrega.EmExecucao);

        Assert.Throws<RegraVioladaException>(() => entrega.Comentar("c1", "carlos", " ", Agora));
    }

    [Fact]
    public void Entra_no_periodo_se_vence_ate_o_fim_ou_ja_tem_evidencia()
    {
        var fim = new DateOnly(2027, 1, 31);
        var vencendo = NoEstado(EstadoEntrega.EmExecucao, prazo: new DateOnly(2027, 1, 31));
        var depoisSemEvidencia = NoEstado(EstadoEntrega.Planejada, prazo: new DateOnly(2027, 5, 31));
        var depoisComEvidencia = NoEstado(EstadoEntrega.Planejada, prazo: new DateOnly(2027, 5, 31));
        depoisComEvidencia.RegistrarEvidencia(EvidenciaDe(depoisComEvidencia));

        Assert.True(vencendo.EntraNoPeriodo(fim));
        Assert.False(depoisSemEvidencia.EntraNoPeriodo(fim));
        Assert.True(depoisComEvidencia.EntraNoPeriodo(fim));
    }
}
