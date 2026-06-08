using System;
using HackCoreBack.Models;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HackCoreBack.Migrations
{
    /// <inheritdoc />
    public partial class AddTeamJoinRequestsTable : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterDatabase()
                .Annotation("Npgsql:Enum:enm_event_type", "general,deadline,meal,workshop,checkpoint")
                .Annotation("Npgsql:Enum:enm_member_role", "admin,manager,participant")
                .Annotation("Npgsql:Enum:enm_notification_type", "announcement,help_request")
                .Annotation("Npgsql:Enum:enm_request_sender", "candidate,team")
                .Annotation("Npgsql:Enum:enm_request_status", "pending,approved_by_captain,approved_by_participant,rejected,canceled")
                .Annotation("Npgsql:Enum:enm_task_status", "to_do,in_progress,done,dropped")
                .Annotation("Npgsql:Enum:enm_team_status", "pending,approved,rejected")
                .Annotation("Npgsql:Enum:enm_timer_status", "not_started,running,paused,finished")
                .OldAnnotation("Npgsql:Enum:enm_event_type", "general,deadline,meal,workshop,checkpoint")
                .OldAnnotation("Npgsql:Enum:enm_member_role", "admin,manager,participant")
                .OldAnnotation("Npgsql:Enum:enm_notification_type", "announcement,help_request")
                .OldAnnotation("Npgsql:Enum:enm_task_status", "to_do,in_progress,done,dropped")
                .OldAnnotation("Npgsql:Enum:enm_team_status", "pending,approved,rejected")
                .OldAnnotation("Npgsql:Enum:enm_timer_status", "not_started,running,paused,finished");

            migrationBuilder.CreateTable(
                name: "team_join_requests",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    team_id = table.Column<Guid>(type: "uuid", nullable: false),
                    member_id = table.Column<Guid>(type: "uuid", nullable: false),
                    message = table.Column<string>(type: "text", nullable: true),
                    status = table.Column<RequestStatus>(type: "enm_request_status", nullable: false, defaultValue: RequestStatus.Pending),
                    sender_type = table.Column<RequestSender>(type: "enm_request_sender", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
                },
                constraints: table =>
                {
                    table.PrimaryKey("team_join_requests_pkey", x => x.id);
                    table.ForeignKey(
                        name: "team_join_requests_member_id_fkey",
                        column: x => x.member_id,
                        principalTable: "participants",
                        principalColumn: "member_id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "team_join_requests_team_id_fkey",
                        column: x => x.team_id,
                        principalTable: "teams",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_team_join_requests_member_id",
                table: "team_join_requests",
                column: "member_id");

            migrationBuilder.CreateIndex(
                name: "IX_team_join_requests_team_id",
                table: "team_join_requests",
                column: "team_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "team_join_requests");

            migrationBuilder.AlterDatabase()
                .Annotation("Npgsql:Enum:enm_event_type", "general,deadline,meal,workshop,checkpoint")
                .Annotation("Npgsql:Enum:enm_member_role", "admin,manager,participant")
                .Annotation("Npgsql:Enum:enm_notification_type", "announcement,help_request")
                .Annotation("Npgsql:Enum:enm_task_status", "to_do,in_progress,done,dropped")
                .Annotation("Npgsql:Enum:enm_team_status", "pending,approved,rejected")
                .Annotation("Npgsql:Enum:enm_timer_status", "not_started,running,paused,finished")
                .OldAnnotation("Npgsql:Enum:enm_event_type", "general,deadline,meal,workshop,checkpoint")
                .OldAnnotation("Npgsql:Enum:enm_member_role", "admin,manager,participant")
                .OldAnnotation("Npgsql:Enum:enm_notification_type", "announcement,help_request")
                .OldAnnotation("Npgsql:Enum:enm_request_sender", "candidate,team")
                .OldAnnotation("Npgsql:Enum:enm_request_status", "pending,approved_by_captain,approved_by_participant,rejected,canceled")
                .OldAnnotation("Npgsql:Enum:enm_task_status", "to_do,in_progress,done,dropped")
                .OldAnnotation("Npgsql:Enum:enm_team_status", "pending,approved,rejected")
                .OldAnnotation("Npgsql:Enum:enm_timer_status", "not_started,running,paused,finished");
        }
    }
}
