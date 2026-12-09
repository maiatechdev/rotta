using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Rotta.Infrastructure.Dados.Migracoes
{
    /// <inheritdoc />
    public partial class Inicial : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "organizacoes",
                columns: table => new
                {
                    id = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    nome = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    tipo = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_organizacoes", x => x.id);
                    table.CheckConstraint("ck_organizacoes_tipo", "tipo IN ('Instituto', 'Empresa')");
                });

            migrationBuilder.CreateTable(
                name: "usuarios",
                columns: table => new
                {
                    id = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    nome = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    email = table.Column<string>(type: "character varying(254)", maxLength: 254, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_usuarios", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "projetos",
                columns: table => new
                {
                    id = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    instituto_id = table.Column<string>(type: "character varying(64)", nullable: false),
                    empresa_id = table.Column<string>(type: "character varying(64)", nullable: false),
                    nome = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    financiador = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    status = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    inicio = table.Column<DateOnly>(type: "date", nullable: false),
                    fim = table.Column<DateOnly>(type: "date", nullable: false),
                    trl_atual = table.Column<int>(type: "integer", nullable: false),
                    trl_meta = table.Column<int>(type: "integer", nullable: false),
                    proxima_prestacao_contas = table.Column<DateOnly>(type: "date", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_projetos", x => x.id);
                    table.CheckConstraint("ck_projetos_financiador", "financiador IN ('EMBRAPII', 'ANP', 'Genérico')");
                    table.CheckConstraint("ck_projetos_periodo", "fim >= inicio");
                    table.CheckConstraint("ck_projetos_status", "status IN ('Planejado', 'Em execução', 'Concluindo', 'Concluído')");
                    table.CheckConstraint("ck_projetos_trl", "trl_atual BETWEEN 1 AND 9 AND trl_meta BETWEEN trl_atual AND 9");
                    table.ForeignKey(
                        name: "fk_projetos_organizacoes_empresa_id",
                        column: x => x.empresa_id,
                        principalTable: "organizacoes",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_projetos_organizacoes_instituto_id",
                        column: x => x.instituto_id,
                        principalTable: "organizacoes",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "convites",
                columns: table => new
                {
                    id = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    instituto_id = table.Column<string>(type: "character varying(64)", nullable: false),
                    email = table.Column<string>(type: "character varying(254)", maxLength: 254, nullable: false),
                    papel = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    empresa_id = table.Column<string>(type: "character varying(64)", nullable: true),
                    criado_por_id = table.Column<string>(type: "character varying(64)", nullable: false),
                    enviado_em = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    expira_em = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    aceito_em = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_convites", x => x.id);
                    table.CheckConstraint("ck_convites_empresa", "(papel = 'RepresentanteEmpresa') = (empresa_id IS NOT NULL)");
                    table.CheckConstraint("ck_convites_papel", "papel IN ('GestorPMO', 'Pesquisador', 'RepresentanteEmpresa')");
                    table.ForeignKey(
                        name: "fk_convites_organizacoes_empresa_id",
                        column: x => x.empresa_id,
                        principalTable: "organizacoes",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_convites_organizacoes_instituto_id",
                        column: x => x.instituto_id,
                        principalTable: "organizacoes",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_convites_usuarios_criado_por_id",
                        column: x => x.criado_por_id,
                        principalTable: "usuarios",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "vinculos",
                columns: table => new
                {
                    usuario_id = table.Column<string>(type: "character varying(64)", nullable: false),
                    organizacao_id = table.Column<string>(type: "character varying(64)", nullable: false),
                    papel = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    cargo = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_vinculos", x => new { x.usuario_id, x.organizacao_id });
                    table.CheckConstraint("ck_vinculos_papel", "papel IN ('GestorPMO', 'Pesquisador', 'RepresentanteEmpresa')");
                    table.ForeignKey(
                        name: "fk_vinculos_organizacoes_organizacao_id",
                        column: x => x.organizacao_id,
                        principalTable: "organizacoes",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_vinculos_usuarios_usuario_id",
                        column: x => x.usuario_id,
                        principalTable: "usuarios",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "marcos",
                columns: table => new
                {
                    id = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    projeto_id = table.Column<string>(type: "character varying(64)", nullable: false),
                    ordem = table.Column<int>(type: "integer", nullable: false),
                    titulo = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    prazo = table.Column<DateOnly>(type: "date", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_marcos", x => x.id);
                    table.CheckConstraint("ck_marcos_ordem", "ordem >= 1");
                    table.ForeignKey(
                        name: "fk_marcos_projetos_projeto_id",
                        column: x => x.projeto_id,
                        principalTable: "projetos",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "participacoes",
                columns: table => new
                {
                    projeto_id = table.Column<string>(type: "character varying(64)", nullable: false),
                    usuario_id = table.Column<string>(type: "character varying(64)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_participacoes", x => new { x.projeto_id, x.usuario_id });
                    table.ForeignKey(
                        name: "fk_participacoes_projetos_projeto_id",
                        column: x => x.projeto_id,
                        principalTable: "projetos",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_participacoes_usuarios_usuario_id",
                        column: x => x.usuario_id,
                        principalTable: "usuarios",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "entregas",
                columns: table => new
                {
                    id = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    projeto_id = table.Column<string>(type: "character varying(64)", nullable: false),
                    marco_id = table.Column<string>(type: "character varying(64)", nullable: false),
                    titulo = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    descricao = table.Column<string>(type: "character varying(4000)", maxLength: 4000, nullable: false),
                    responsavel_id = table.Column<string>(type: "character varying(64)", nullable: false),
                    prazo = table.Column<DateOnly>(type: "date", nullable: false),
                    estado = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_entregas", x => x.id);
                    table.CheckConstraint("ck_entregas_estado", "estado IN ('Planejada', 'Em execução', 'Aguardando aprovação', 'Devolvida', 'Aprovada')");
                    table.ForeignKey(
                        name: "fk_entregas_marcos_marco_id",
                        column: x => x.marco_id,
                        principalTable: "marcos",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_entregas_projetos_projeto_id",
                        column: x => x.projeto_id,
                        principalTable: "projetos",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_entregas_usuarios_responsavel_id",
                        column: x => x.responsavel_id,
                        principalTable: "usuarios",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "comentarios",
                columns: table => new
                {
                    id = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    entrega_id = table.Column<string>(type: "character varying(64)", nullable: false),
                    autor_id = table.Column<string>(type: "character varying(64)", nullable: false),
                    texto = table.Column<string>(type: "character varying(4000)", maxLength: 4000, nullable: false),
                    criado_em = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_comentarios", x => x.id);
                    table.ForeignKey(
                        name: "fk_comentarios_entregas_entrega_id",
                        column: x => x.entrega_id,
                        principalTable: "entregas",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_comentarios_usuarios_autor_id",
                        column: x => x.autor_id,
                        principalTable: "usuarios",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "decisoes",
                columns: table => new
                {
                    id = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    entrega_id = table.Column<string>(type: "character varying(64)", nullable: false),
                    tipo = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    por_id = table.Column<string>(type: "character varying(64)", nullable: false),
                    motivo = table.Column<string>(type: "character varying(4000)", maxLength: 4000, nullable: true),
                    em = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_decisoes", x => x.id);
                    table.CheckConstraint("ck_decisoes_motivo", "tipo <> 'Devolvida' OR (motivo IS NOT NULL AND length(btrim(motivo)) > 0)");
                    table.CheckConstraint("ck_decisoes_tipo", "tipo IN ('Aprovada', 'Devolvida')");
                    table.ForeignKey(
                        name: "fk_decisoes_entregas_entrega_id",
                        column: x => x.entrega_id,
                        principalTable: "entregas",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_decisoes_usuarios_por_id",
                        column: x => x.por_id,
                        principalTable: "usuarios",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "eventos_auditoria",
                columns: table => new
                {
                    id = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    instituto_id = table.Column<string>(type: "character varying(64)", nullable: false),
                    projeto_id = table.Column<string>(type: "character varying(64)", nullable: true),
                    entrega_id = table.Column<string>(type: "character varying(64)", nullable: true),
                    ator_id = table.Column<string>(type: "character varying(64)", nullable: false),
                    tipo = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                    texto = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    em = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_eventos_auditoria", x => x.id);
                    table.ForeignKey(
                        name: "fk_eventos_auditoria_entregas_entrega_id",
                        column: x => x.entrega_id,
                        principalTable: "entregas",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_eventos_auditoria_organizacoes_instituto_id",
                        column: x => x.instituto_id,
                        principalTable: "organizacoes",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_eventos_auditoria_projetos_projeto_id",
                        column: x => x.projeto_id,
                        principalTable: "projetos",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_eventos_auditoria_usuarios_ator_id",
                        column: x => x.ator_id,
                        principalTable: "usuarios",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "evidencias",
                columns: table => new
                {
                    id = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    entrega_id = table.Column<string>(type: "character varying(64)", nullable: false),
                    nome_arquivo = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    tipo_conteudo = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    tamanho_bytes = table.Column<long>(type: "bigint", nullable: false),
                    chave_armazenamento = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    descricao = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    enviada_por_id = table.Column<string>(type: "character varying(64)", nullable: false),
                    enviada_em = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_evidencias", x => x.id);
                    table.CheckConstraint("ck_evidencias_tamanho", "tamanho_bytes > 0 AND tamanho_bytes <= 20971520");
                    table.ForeignKey(
                        name: "fk_evidencias_entregas_entrega_id",
                        column: x => x.entrega_id,
                        principalTable: "entregas",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_evidencias_usuarios_enviada_por_id",
                        column: x => x.enviada_por_id,
                        principalTable: "usuarios",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "ix_comentarios_autor_id",
                table: "comentarios",
                column: "autor_id");

            migrationBuilder.CreateIndex(
                name: "ix_comentarios_entrega_id",
                table: "comentarios",
                column: "entrega_id");

            migrationBuilder.CreateIndex(
                name: "ix_convites_criado_por_id",
                table: "convites",
                column: "criado_por_id");

            migrationBuilder.CreateIndex(
                name: "ix_convites_empresa_id",
                table: "convites",
                column: "empresa_id");

            migrationBuilder.CreateIndex(
                name: "ix_convites_instituto_id_email",
                table: "convites",
                columns: new[] { "instituto_id", "email" });

            migrationBuilder.CreateIndex(
                name: "ix_decisoes_entrega_id",
                table: "decisoes",
                column: "entrega_id");

            migrationBuilder.CreateIndex(
                name: "ix_decisoes_por_id",
                table: "decisoes",
                column: "por_id");

            migrationBuilder.CreateIndex(
                name: "ix_entregas_marco_id",
                table: "entregas",
                column: "marco_id");

            migrationBuilder.CreateIndex(
                name: "ix_entregas_projeto_id",
                table: "entregas",
                column: "projeto_id");

            migrationBuilder.CreateIndex(
                name: "ix_entregas_responsavel_id",
                table: "entregas",
                column: "responsavel_id");

            migrationBuilder.CreateIndex(
                name: "ix_eventos_auditoria_ator_id",
                table: "eventos_auditoria",
                column: "ator_id");

            migrationBuilder.CreateIndex(
                name: "ix_eventos_auditoria_entrega_id",
                table: "eventos_auditoria",
                column: "entrega_id");

            migrationBuilder.CreateIndex(
                name: "ix_eventos_auditoria_instituto_id_em",
                table: "eventos_auditoria",
                columns: new[] { "instituto_id", "em" });

            migrationBuilder.CreateIndex(
                name: "ix_eventos_auditoria_projeto_id_em",
                table: "eventos_auditoria",
                columns: new[] { "projeto_id", "em" });

            migrationBuilder.CreateIndex(
                name: "ix_evidencias_chave_armazenamento",
                table: "evidencias",
                column: "chave_armazenamento",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_evidencias_entrega_id",
                table: "evidencias",
                column: "entrega_id");

            migrationBuilder.CreateIndex(
                name: "ix_evidencias_enviada_por_id",
                table: "evidencias",
                column: "enviada_por_id");

            migrationBuilder.CreateIndex(
                name: "ix_marcos_projeto_id_ordem",
                table: "marcos",
                columns: new[] { "projeto_id", "ordem" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_participacoes_usuario_id",
                table: "participacoes",
                column: "usuario_id");

            migrationBuilder.CreateIndex(
                name: "ix_projetos_empresa_id",
                table: "projetos",
                column: "empresa_id");

            migrationBuilder.CreateIndex(
                name: "ix_projetos_instituto_id",
                table: "projetos",
                column: "instituto_id");

            migrationBuilder.CreateIndex(
                name: "ix_usuarios_email",
                table: "usuarios",
                column: "email",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_vinculos_organizacao_id",
                table: "vinculos",
                column: "organizacao_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "comentarios");

            migrationBuilder.DropTable(
                name: "convites");

            migrationBuilder.DropTable(
                name: "decisoes");

            migrationBuilder.DropTable(
                name: "eventos_auditoria");

            migrationBuilder.DropTable(
                name: "evidencias");

            migrationBuilder.DropTable(
                name: "participacoes");

            migrationBuilder.DropTable(
                name: "vinculos");

            migrationBuilder.DropTable(
                name: "entregas");

            migrationBuilder.DropTable(
                name: "marcos");

            migrationBuilder.DropTable(
                name: "usuarios");

            migrationBuilder.DropTable(
                name: "projetos");

            migrationBuilder.DropTable(
                name: "organizacoes");
        }
    }
}
