using HackCoreBack.Models;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HackCoreBack.Migrations
{
    /// <inheritdoc />
    public partial class AddProjectLinksToTeams : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<ProjectLinks>(
                name: "project_links",
                table: "teams",
                type: "jsonb",
                nullable: false,
                defaultValueSql: "'{}'::jsonb");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "project_links",
                table: "teams");
        }
    }
}
