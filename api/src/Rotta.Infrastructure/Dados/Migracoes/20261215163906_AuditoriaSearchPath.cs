using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Rotta.Infrastructure.Dados.Migracoes
{
    /// <inheritdoc />
    public partial class AuditoriaSearchPath : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // search_path fixo (#92, aviso 0011 do Supabase): a função não resolve nome nenhum pelo
            // caminho de busca de quem a chama. Ela só lança o erro, então nada muda no comportamento.
            migrationBuilder.Sql("ALTER FUNCTION auditoria_somente_insercao() SET search_path = '';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("ALTER FUNCTION auditoria_somente_insercao() RESET search_path;");
        }
    }
}
