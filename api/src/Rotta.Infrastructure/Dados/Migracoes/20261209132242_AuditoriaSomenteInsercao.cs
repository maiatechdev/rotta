using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Rotta.Infrastructure.Dados.Migracoes
{
    /// <summary>
    /// A auditoria só aceita inserção, também no banco: qualquer UPDATE, DELETE ou TRUNCATE em
    /// eventos_auditoria é recusado, venha de onde vier (API, script ou console do Supabase).
    /// </summary>
    public partial class AuditoriaSomenteInsercao : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                CREATE FUNCTION auditoria_somente_insercao() RETURNS trigger
                LANGUAGE plpgsql AS $$
                BEGIN
                    RAISE EXCEPTION 'A auditoria só aceita inserção: % não é permitido em eventos_auditoria.', TG_OP
                        USING ERRCODE = 'insufficient_privilege';
                END;
                $$;

                CREATE TRIGGER eventos_auditoria_sem_alteracao
                    BEFORE UPDATE OR DELETE ON eventos_auditoria
                    FOR EACH ROW EXECUTE FUNCTION auditoria_somente_insercao();

                CREATE TRIGGER eventos_auditoria_sem_truncate
                    BEFORE TRUNCATE ON eventos_auditoria
                    FOR EACH STATEMENT EXECUTE FUNCTION auditoria_somente_insercao();
                """);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DROP TRIGGER IF EXISTS eventos_auditoria_sem_truncate ON eventos_auditoria;
                DROP TRIGGER IF EXISTS eventos_auditoria_sem_alteracao ON eventos_auditoria;
                DROP FUNCTION IF EXISTS auditoria_somente_insercao();
                """);
        }
    }
}
