using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HackCoreBack.Migrations
{
    /// <inheritdoc />
    public partial class ФввHackathonCreatorColumn : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "creator_id",
                table: "hackathons",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "creator_id",
                table: "hackathons");
        }
    }
}
