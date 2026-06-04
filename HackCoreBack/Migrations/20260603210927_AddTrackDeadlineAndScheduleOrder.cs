using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HackCoreBack.Migrations
{
    /// <inheritdoc />
    public partial class AddTrackDeadlineAndScheduleOrder : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "order",
                table: "schedules",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<DateTime>(
                name: "qualification_deadline",
                table: "hackathon_tracks",
                type: "timestamp with time zone",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "order",
                table: "schedules");

            migrationBuilder.DropColumn(
                name: "qualification_deadline",
                table: "hackathon_tracks");
        }
    }
}
