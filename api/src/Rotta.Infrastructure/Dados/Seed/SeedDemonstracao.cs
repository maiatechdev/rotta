using Microsoft.EntityFrameworkCore;
using Rotta.Domain.Auditoria;
using Rotta.Domain.Comum;
using Rotta.Domain.Organizacoes;
using Rotta.Domain.Projetos;

namespace Rotta.Infrastructure.Dados.Seed;

/// <summary>
/// Dados fictícios da demonstração, iguais aos do protótipo (src/mocks/dados.ts).
/// Nenhum nome aqui é de pessoa, empresa ou instituição real.
/// Roda só nos ambientes de desenvolvimento e demonstração (ver <see cref="PreparacaoBanco"/>).
/// </summary>
public static class SeedDemonstracao
{
    public const string InstitutoId = "ict-exemplo";

    /// <summary>Insere os dados se o banco ainda não tem nenhuma organização. Devolve true se inseriu.</summary>
    public static async Task<bool> AplicarAsync(RottaDbContext db, CancellationToken ct = default)
    {
        if (await db.Organizacoes.AnyAsync(ct)) return false;

        // Organizações
        var ict = new Organizacao(InstitutoId, "Instituto de Tecnologia Exemplo", TipoOrganizacao.Instituto);
        var horizonte = new Organizacao("emp-horizonte", "Montadora Horizonte S.A.", TipoOrganizacao.Empresa);
        var mare = new Organizacao("emp-mare", "Petroquímica Maré Alta S.A.", TipoOrganizacao.Empresa);
        var vale = new Organizacao("emp-vale", "Metalúrgica Vale Claro Ltda.", TipoOrganizacao.Empresa);
        db.Organizacoes.AddRange(ict, horizonte, mare, vale);

        // Pessoas e vínculos
        Usuario Pessoa(string id, string nome, string email, Organizacao org, Papel papel, string cargo)
        {
            var u = new Usuario(id, nome, email);
            u.Vincular(org, papel, cargo);
            db.Usuarios.Add(u);
            return u;
        }
        Pessoa("marina", "Marina Duarte", "marina@instituto.exemplo", ict, Papel.GestorPMO, "Gestora do PMO");
        Pessoa("rafael", "Rafael Nogueira", "rafael@instituto.exemplo", ict, Papel.Pesquisador, "Pesquisador e líder técnico");
        Pessoa("julia", "Júlia Barreto", "julia@instituto.exemplo", ict, Papel.Pesquisador, "Pesquisadora");
        Pessoa("carlos", "Carlos Medeiros", "carlos@empresa.exemplo", horizonte, Papel.RepresentanteEmpresa, "Engenheiro de baterias");
        Pessoa("helena", "Helena Prado", "helena@empresa.exemplo", mare, Papel.RepresentanteEmpresa, "Coordenadora de integridade");
        Pessoa("otavio", "Otávio Lacerda", "otavio@empresa.exemplo", vale, Papel.RepresentanteEmpresa, "Gerente de qualidade");
        var representantePorEmpresa = new Dictionary<string, string>
        {
            [horizonte.Id] = "carlos",
            [mare.Id] = "helena",
            [vale.Id] = "otavio",
        };

        // Projetos, participantes e marcos
        Projeto NovoProjeto(string id, string empresaId, string nome, Financiador fin, StatusProjeto status,
            string inicio, string fim, int trlAtual, int trlMeta, string prestacao, string[] participantes,
            (string Id, string Titulo, string Prazo)[] marcos)
        {
            var p = new Projeto(id, InstitutoId, empresaId, nome, fin, status, D(inicio), D(fim), trlAtual, trlMeta, D(prestacao));
            foreach (var u in participantes) p.AdicionarParticipante(u);
            foreach (var m in marcos) p.AdicionarMarco(m.Id, m.Titulo, D(m.Prazo));
            db.Projetos.Add(p);
            return p;
        }

        var projetos = new[]
        {
            NovoProjeto("baterias", horizonte.Id, "Sistema de diagnóstico de baterias para veículos elétricos",
                Financiador.EMBRAPII, StatusProjeto.EmExecucao, "2026-08-03", "2027-07-30", 3, 6, "2027-01-31",
                ["marina", "rafael", "julia", "carlos"],
                [("bat-m1", "Requisitos e plano de ensaios", "2026-12-15"), ("bat-m2", "Bancada e coleta de dados", "2027-01-22"),
                 ("bat-m3", "Modelo de diagnóstico", "2027-05-31"), ("bat-m4", "Protótipo integrado (TRL 6)", "2027-07-30")]),
            NovoProjeto("corrosao", mare.Id, "Monitoramento de corrosão em dutos submarinos",
                Financiador.ANP, StatusProjeto.EmExecucao, "2026-05-04", "2027-10-29", 4, 7, "2027-03-15",
                ["marina", "julia", "helena"],
                [("cor-m1", "Seleção de sensores", "2026-09-30"), ("cor-m2", "Ensaio em tanque", "2027-02-26"),
                 ("cor-m3", "Modelo de previsão", "2027-07-30"), ("cor-m4", "Piloto em campo", "2027-10-29")]),
            NovoProjeto("soldas", vale.Id, "Plataforma de inspeção visual de soldas",
                Financiador.Generico, StatusProjeto.Planejado, "2027-02-01", "2027-12-17", 2, 5, "2027-06-30",
                ["marina", "rafael", "otavio"],
                [("sol-m1", "Levantamento de defeitos", "2027-03-31"), ("sol-m2", "Base de imagens", "2027-06-30"),
                 ("sol-m3", "Classificador", "2027-09-30"), ("sol-m4", "Validação na linha", "2027-12-17")]),
            NovoProjeto("composito", horizonte.Id, "Compósito leve para carcaça de bateria",
                Financiador.EMBRAPII, StatusProjeto.Concluindo, "2026-01-12", "2026-12-18", 5, 6, "2027-01-31",
                ["marina", "julia", "carlos"],
                [("cmp-m1", "Formulação do laminado", "2026-03-31"), ("cmp-m2", "Corpos de prova", "2026-06-30"),
                 ("cmp-m3", "Ensaios mecânicos", "2026-09-30"), ("cmp-m4", "Protótipo da carcaça", "2026-12-18")]),
        };
        var projetoDoMarco = projetos.SelectMany(p => p.Marcos).ToDictionary(m => m.Id, m => m.ProjetoId);
        var empresaDoProjeto = projetos.ToDictionary(p => p.Id, p => p.EmpresaId);

        // Entregas
        var entregas = new List<Entrega>();
        Entrega NovaEntrega(string id, string marcoId, string titulo, string responsavel, string prazo, EstadoEntrega estado, string descricao = "")
        {
            var e = new Entrega(id, projetoDoMarco[marcoId], marcoId, titulo, descricao, responsavel, D(prazo));
            e.DefinirEstadoDoSeed(estado);
            entregas.Add(e);
            return e;
        }
        void Evidencia(Entrega e, string id, string nome, int kb, string descricao, string por, string em) =>
            e.AnexarEvidenciaDoSeed(new Evidencia(id, e.Id, nome, "application/pdf", kb * 1024L, null, descricao, por, M(em)));

        // Projeto principal: 1 aprovada, 1 devolvida, 1 aguardando, 1 atrasada, as outras em execução ou planejadas.
        var bat1 = NovaEntrega("bat-e1", "bat-m1", "Levantamento de requisitos da bateria", "rafael", "2026-11-20", EstadoEntrega.Aprovada,
            "Requisitos elétricos, térmicos e de segurança das células de teste, levantados com a equipe da empresa parceira.");
        Evidencia(bat1, "ev1", "Especificação de requisitos v1.pdf", 1840, "Requisitos consolidados após a reunião de alinhamento.", "rafael", "2026-11-17");
        Evidencia(bat1, "ev2", "Ata de reunião de alinhamento 12-11.pdf", 312, "Ata com as decisões da reunião de 12/11.", "rafael", "2026-11-13");
        bat1.Comentar("c1", "carlos", "Requisitos de temperatura conferem com o nosso padrão interno. Aprovado.", M("2026-11-19"));

        var bat2 = NovaEntrega("bat-e2", "bat-m1", "Plano de ensaios de bancada", "julia", "2026-12-08", EstadoEntrega.AguardandoAprovacao,
            "Sequência de ensaios de carga, descarga e envelhecimento acelerado, com critérios de parada.");
        Evidencia(bat2, "ev3", "Plano de ensaios v3.pdf", 2210, "Versão com os critérios de parada revisados.", "julia", "2026-11-28");

        var bat3 = NovaEntrega("bat-e3", "bat-m2", "Montagem da bancada de ensaio", "rafael", "2026-12-11", EstadoEntrega.Devolvida,
            "Bancada com fonte programável, carga eletrônica e câmara térmica, pronta para o primeiro ciclo.");
        Evidencia(bat3, "ev4", "Fotos da bancada montada.pdf", 4630, "Registro fotográfico da montagem.", "rafael", "2026-11-26");
        const string motivoDevolucao = "Faltou o diagrama de aterramento. Anexe o diagrama e envie de novo.";
        bat3.Comentar("c2", "carlos", motivoDevolucao, M("2026-11-30"));
        bat3.RegistrarDecisaoDoSeed(Entrega.NovaDecisaoDoSeed("dec-bat-e3", bat3.Id, TipoDecisao.Devolvida, "carlos", motivoDevolucao, M("2026-11-30")));

        NovaEntrega("bat-e4", "bat-m2", "Base de dados de ciclos de carga", "rafael", "2026-11-27", EstadoEntrega.EmExecucao,
            "Registros de carga e descarga das células ensaiadas, com temperatura e tensão por ciclo.");
        NovaEntrega("bat-e5", "bat-m3", "Modelo de estimativa de estado de saúde", "julia", "2027-04-30", EstadoEntrega.EmExecucao,
            "Modelo que estima o estado de saúde da bateria a partir dos ciclos registrados.");
        NovaEntrega("bat-e6", "bat-m3", "Validação do modelo em bancada", "julia", "2027-05-31", EstadoEntrega.Planejada);
        NovaEntrega("bat-e7", "bat-m4", "Integração no veículo de teste", "rafael", "2027-06-30", EstadoEntrega.Planejada);
        NovaEntrega("bat-e8", "bat-m4", "Relatório final e transferência", "rafael", "2027-07-30", EstadoEntrega.Planejada);

        // Corrosão (ANP)
        var cor1 = NovaEntrega("cor-e1", "cor-m1", "Comparativo de sensores", "julia", "2026-09-15", EstadoEntrega.Aprovada);
        Evidencia(cor1, "ev5", "Comparativo de sensores v2.pdf", 1520, "Seis sensores comparados em bancada.", "julia", "2026-09-12");
        var cor2 = NovaEntrega("cor-e2", "cor-m1", "Especificação do sensor escolhido", "julia", "2026-09-30", EstadoEntrega.Aprovada);
        Evidencia(cor2, "ev6", "Especificação do sensor.pdf", 980, "Sensor selecionado e justificativa.", "julia", "2026-09-28");
        NovaEntrega("cor-e3", "cor-m2", "Montagem do tanque de ensaio", "julia", "2026-12-18", EstadoEntrega.EmExecucao);
        NovaEntrega("cor-e4", "cor-m2", "Relatório do primeiro ensaio", "julia", "2027-02-26", EstadoEntrega.Planejada);
        NovaEntrega("cor-e5", "cor-m3", "Modelo de previsão de taxa de corrosão", "julia", "2027-06-30", EstadoEntrega.Planejada);
        NovaEntrega("cor-e6", "cor-m3", "Validação com dados de campo", "julia", "2027-07-30", EstadoEntrega.Planejada);
        NovaEntrega("cor-e7", "cor-m4", "Instalação do piloto", "julia", "2027-09-30", EstadoEntrega.Planejada);
        NovaEntrega("cor-e8", "cor-m4", "Relatório do piloto", "julia", "2027-10-29", EstadoEntrega.Planejada);

        // Soldas (Genérico, ainda planejado)
        foreach (var (id, marco, titulo, prazo) in new[]
        {
            ("sol-e1", "sol-m1", "Catálogo de defeitos de solda", "2027-03-15"),
            ("sol-e2", "sol-m1", "Critérios de aceitação", "2027-03-31"),
            ("sol-e3", "sol-m2", "Coleta de imagens na linha", "2027-05-31"),
            ("sol-e4", "sol-m2", "Rotulagem da base", "2027-06-30"),
            ("sol-e5", "sol-m3", "Primeiro classificador", "2027-08-31"),
            ("sol-e6", "sol-m3", "Avaliação de desempenho", "2027-09-30"),
            ("sol-e7", "sol-m4", "Piloto na linha de produção", "2027-11-30"),
            ("sol-e8", "sol-m4", "Relatório de validação", "2027-12-17"),
        })
        {
            NovaEntrega(id, marco, titulo, "rafael", prazo, EstadoEntrega.Planejada);
        }

        // Compósito (quase concluído)
        NovaEntrega("cmp-e1", "cmp-m1", "Formulação inicial do laminado", "julia", "2026-03-20", EstadoEntrega.Aprovada);
        NovaEntrega("cmp-e2", "cmp-m1", "Ficha técnica dos insumos", "julia", "2026-03-31", EstadoEntrega.Aprovada);
        NovaEntrega("cmp-e3", "cmp-m2", "Corpos de prova lote 1", "julia", "2026-05-29", EstadoEntrega.Aprovada);
        NovaEntrega("cmp-e4", "cmp-m2", "Relatório de fabricação", "julia", "2026-06-30", EstadoEntrega.Aprovada);
        NovaEntrega("cmp-e5", "cmp-m3", "Ensaios de tração e impacto", "julia", "2026-09-15", EstadoEntrega.Aprovada);
        NovaEntrega("cmp-e6", "cmp-m3", "Relatório de ensaios mecânicos", "julia", "2026-09-30", EstadoEntrega.Aprovada);
        NovaEntrega("cmp-e7", "cmp-m4", "Carcaça protótipo", "julia", "2026-12-04", EstadoEntrega.Aprovada);
        NovaEntrega("cmp-e8", "cmp-m4", "Relatório final do compósito", "julia", "2026-12-18", EstadoEntrega.EmExecucao);

        // Aprovações: quem aprovou é o representante da empresa do projeto.
        var dataAprovacao = new Dictionary<string, string> { ["bat-e1"] = "2026-11-19", ["cmp-e7"] = "2026-11-27" };
        foreach (var e in entregas.Where(e => e.Estado == EstadoEntrega.Aprovada))
        {
            var porId = representantePorEmpresa[empresaDoProjeto[e.ProjetoId]];
            var em = dataAprovacao.TryGetValue(e.Id, out var data) ? D(data) : e.Prazo;
            e.RegistrarDecisaoDoSeed(Entrega.NovaDecisaoDoSeed($"dec-{e.Id}", e.Id, TipoDecisao.Aprovada, porId, null, M(em)));

            // Nada é aprovado sem prova: as aprovadas que não traziam arquivo ganham um registro.
            if (e.Evidencias.Count == 0)
            {
                e.AnexarEvidenciaDoSeed(new Evidencia($"ev-{e.Id}", e.Id, $"{e.Titulo} - registro.pdf", "application/pdf", 640 * 1024L,
                    null, "Registro da entrega enviado para aprovação.", e.ResponsavelId, M(em.AddDays(-2))));
            }
        }
        db.Entregas.AddRange(entregas);

        // Histórico
        void Evento(string id, string projetoId, string entregaId, string ator, string tipo, string texto, string em) =>
            db.EventosAuditoria.Add(new EventoAuditoria(id, InstitutoId, projetoId, entregaId, ator, tipo, texto, M(em)));
        Evento("h1", "baterias", "bat-e3", "carlos", "entrega.devolvida", "Carlos devolveu \"Montagem da bancada de ensaio\"", "2026-11-30");
        Evento("h2", "baterias", "bat-e2", "julia", "evidencia.enviada", "Júlia enviou \"Plano de ensaios de bancada\" para aprovação", "2026-11-28");
        Evento("h3", "baterias", "bat-e3", "rafael", "evidencia.enviada", "Rafael enviou \"Montagem da bancada de ensaio\" para aprovação", "2026-11-26");
        Evento("h4", "baterias", "bat-e1", "carlos", "entrega.aprovada", "Carlos aprovou \"Levantamento de requisitos da bateria\"", "2026-11-19");
        Evento("h5", "composito", "cmp-e7", "carlos", "entrega.aprovada", "Carlos aprovou \"Carcaça protótipo\"", "2026-11-27");
        Evento("h6", "corrosao", "cor-e3", "julia", "entrega.iniciada", "Júlia iniciou \"Montagem do tanque de ensaio\"", "2026-11-24");

        await db.SaveChangesAsync(ct);
        return true;
    }

    private static DateOnly D(string iso) => DateOnly.ParseExact(iso, "yyyy-MM-dd");

    /// <summary>
    /// Momento do seed: meio-dia em Brasília (15h UTC) do dia informado, para a data não mudar
    /// ao converter de fuso.
    /// </summary>
    private static DateTimeOffset M(string iso) => M(D(iso));

    private static DateTimeOffset M(DateOnly dia) => new(dia.ToDateTime(new TimeOnly(15, 0)), TimeSpan.Zero);
}
