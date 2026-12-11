using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Rotta.Infrastructure.Dados.Migracoes
{
    /// <inheritdoc />
    public partial class LinkDoConvite : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "token_hash",
                table: "convites",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "ix_convites_token_hash",
                table: "convites",
                column: "token_hash",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_convites_token_hash",
                table: "convites");

            migrationBuilder.DropColumn(
                name: "token_hash",
                table: "convites");
        }
    }
}
