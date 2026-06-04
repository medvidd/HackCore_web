using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HackCoreBack.Migrations
{
    /// <inheritdoc />
    public partial class UpdateJudgingSystem : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<double>(
                name: "points",
                table: "scores",
                type: "double precision",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "integer");

            migrationBuilder.AlterColumn<double>(
                name: "max_points",
                table: "judging_criteria",
                type: "double precision",
                nullable: false,
                defaultValue: 10.0,
                oldClrType: typeof(int),
                oldType: "integer",
                oldDefaultValue: 10);

            migrationBuilder.AddColumn<Guid>(
                name: "track_id",
                table: "judging_criteria",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.CreateTable(
                name: "judge_feedbacks",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    team_id = table.Column<Guid>(type: "uuid", nullable: false),
                    judge_id = table.Column<Guid>(type: "uuid", nullable: false),
                    comment = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("judge_feedbacks_pkey", x => x.id);
                    table.ForeignKey(
                        name: "judge_feedbacks_judge_id_fkey",
                        column: x => x.judge_id,
                        principalTable: "hackathon_members",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "judge_feedbacks_team_id_fkey",
                        column: x => x.team_id,
                        principalTable: "teams",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_judging_criteria_track_id",
                table: "judging_criteria",
                column: "track_id");

            migrationBuilder.CreateIndex(
                name: "IX_judge_feedbacks_judge_id",
                table: "judge_feedbacks",
                column: "judge_id");

            migrationBuilder.CreateIndex(
                name: "judge_feedbacks_team_id_judge_id_key",
                table: "judge_feedbacks",
                columns: new[] { "team_id", "judge_id" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "judging_criteria_track_id_fkey",
                table: "judging_criteria",
                column: "track_id",
                principalTable: "hackathon_tracks",
                principalColumn: "id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "judging_criteria_track_id_fkey",
                table: "judging_criteria");

            migrationBuilder.DropTable(
                name: "judge_feedbacks");

            migrationBuilder.DropIndex(
                name: "IX_judging_criteria_track_id",
                table: "judging_criteria");

            migrationBuilder.DropColumn(
                name: "track_id",
                table: "judging_criteria");

            migrationBuilder.AlterColumn<int>(
                name: "points",
                table: "scores",
                type: "integer",
                nullable: false,
                oldClrType: typeof(double),
                oldType: "double precision");

            migrationBuilder.AlterColumn<int>(
                name: "max_points",
                table: "judging_criteria",
                type: "integer",
                nullable: false,
                defaultValue: 10,
                oldClrType: typeof(double),
                oldType: "double precision",
                oldDefaultValue: 10.0);
        }
    }
}
