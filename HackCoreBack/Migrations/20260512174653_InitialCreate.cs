using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HackCoreBack.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterDatabase()
                .Annotation("Npgsql:Enum:enm_event_type", "general,deadline,meal,workshop,checkpoint")
                .Annotation("Npgsql:Enum:enm_member_role", "admin,manager,participant")
                .Annotation("Npgsql:Enum:enm_notification_type", "announcement,help_request")
                .Annotation("Npgsql:Enum:enm_task_status", "to_do,in_progress,done,dropped")
                .Annotation("Npgsql:Enum:enm_team_status", "pending,approved,rejected")
                .Annotation("Npgsql:Enum:enm_timer_status", "not_started,running,paused,finished");

            migrationBuilder.CreateTable(
                name: "categories",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("categories_pkey", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "hackathons",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    description = table.Column<string>(type: "text", nullable: true),
                    logo_url = table.Column<string>(type: "text", nullable: true),
                    theme_color_hex = table.Column<string>(type: "character varying(7)", maxLength: 7, nullable: false, defaultValueSql: "'#000000'::character varying"),
                    join_code = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                    start_date = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    end_date = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    allocated_coding_minutes = table.Column<int>(type: "integer", nullable: false, defaultValue: 1440),
                    active_freeze_time = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    paused_remaining_seconds = table.Column<int>(type: "integer", nullable: true),
                    coding_timer_status = table.Column<int>(type: "enm_timer_status", nullable: false, defaultValueSql: "'not_started'::enm_timer_status"),
                    max_teams = table.Column<int>(type: "integer", nullable: false),
                    max_team_members = table.Column<int>(type: "integer", nullable: false),
                    are_results_published = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("hackathons_pkey", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "users",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    first_name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    last_name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    email = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    password_hash = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    phone_number = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: true),
                    birthday = table.Column<DateOnly>(type: "date", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("users_pkey", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "hackathon_tracks",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    hackathon_id = table.Column<Guid>(type: "uuid", nullable: false),
                    category_id = table.Column<Guid>(type: "uuid", nullable: false),
                    qualification_guidelines = table.Column<string>(type: "text", nullable: true),
                    main_task_guidelines = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("hackathon_tracks_pkey", x => x.id);
                    table.ForeignKey(
                        name: "hackathon_tracks_category_id_fkey",
                        column: x => x.category_id,
                        principalTable: "categories",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "hackathon_tracks_hackathon_id_fkey",
                        column: x => x.hackathon_id,
                        principalTable: "hackathons",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "judging_criteria",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    hackathon_id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    max_points = table.Column<int>(type: "integer", nullable: false, defaultValue: 10)
                },
                constraints: table =>
                {
                    table.PrimaryKey("judging_criteria_pkey", x => x.id);
                    table.ForeignKey(
                        name: "judging_criteria_hackathon_id_fkey",
                        column: x => x.hackathon_id,
                        principalTable: "hackathons",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "schedules",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    hackathon_id = table.Column<Guid>(type: "uuid", nullable: false),
                    title = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    description = table.Column<string>(type: "text", nullable: true),
                    event_type = table.Column<int>(type: "enm_event_type", nullable: false, defaultValueSql: "'general'::enm_event_type"),
                    start_time = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    end_time = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("schedules_pkey", x => x.id);
                    table.ForeignKey(
                        name: "schedules_hackathon_id_fkey",
                        column: x => x.hackathon_id,
                        principalTable: "hackathons",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "hackathon_members",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    hackathon_id = table.Column<Guid>(type: "uuid", nullable: false),
                    role = table.Column<int>(type: "enm_member_role", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("hackathon_members_pkey", x => x.id);
                    table.ForeignKey(
                        name: "hackathon_members_hackathon_id_fkey",
                        column: x => x.hackathon_id,
                        principalTable: "hackathons",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "hackathon_members_user_id_fkey",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "teams",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    hackathon_id = table.Column<Guid>(type: "uuid", nullable: false),
                    track_id = table.Column<Guid>(type: "uuid", nullable: true),
                    name = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    qualification_link = table.Column<string>(type: "text", nullable: true),
                    status = table.Column<int>(type: "enm_team_status", nullable: false, defaultValueSql: "'pending'::enm_team_status"),
                    is_looking_for_members = table.Column<bool>(type: "boolean", nullable: false, defaultValue: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("teams_pkey", x => x.id);
                    table.ForeignKey(
                        name: "teams_hackathon_id_fkey",
                        column: x => x.hackathon_id,
                        principalTable: "hackathons",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "teams_track_id_fkey",
                        column: x => x.track_id,
                        principalTable: "hackathon_tracks",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "kanban_tasks",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    team_id = table.Column<Guid>(type: "uuid", nullable: false),
                    assignee_id = table.Column<Guid>(type: "uuid", nullable: true),
                    title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    description = table.Column<string>(type: "text", nullable: true),
                    status = table.Column<int>(type: "enm_task_status", nullable: false, defaultValueSql: "'to_do'::enm_task_status"),
                    order_index = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("kanban_tasks_pkey", x => x.id);
                    table.ForeignKey(
                        name: "kanban_tasks_assignee_id_fkey",
                        column: x => x.assignee_id,
                        principalTable: "hackathon_members",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "kanban_tasks_team_id_fkey",
                        column: x => x.team_id,
                        principalTable: "teams",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "notifications",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    hackathon_id = table.Column<Guid>(type: "uuid", nullable: false),
                    sender_id = table.Column<Guid>(type: "uuid", nullable: false),
                    target_team_id = table.Column<Guid>(type: "uuid", nullable: true),
                    tag = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    message = table.Column<string>(type: "text", nullable: true),
                    type = table.Column<int>(type: "enm_notification_type", nullable: false),
                    is_resolved = table.Column<bool>(type: "boolean", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
                },
                constraints: table =>
                {
                    table.PrimaryKey("notifications_pkey", x => x.id);
                    table.ForeignKey(
                        name: "notifications_hackathon_id_fkey",
                        column: x => x.hackathon_id,
                        principalTable: "hackathons",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "notifications_sender_id_fkey",
                        column: x => x.sender_id,
                        principalTable: "hackathon_members",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "notifications_target_team_id_fkey",
                        column: x => x.target_team_id,
                        principalTable: "teams",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "participants",
                columns: table => new
                {
                    member_id = table.Column<Guid>(type: "uuid", nullable: false),
                    team_id = table.Column<Guid>(type: "uuid", nullable: true),
                    role_in_team = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    skills = table.Column<string>(type: "jsonb", nullable: true, defaultValueSql: "'[]'::jsonb"),
                    description = table.Column<string>(type: "text", nullable: true),
                    is_present = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("participants_pkey", x => x.member_id);
                    table.ForeignKey(
                        name: "participants_member_id_fkey",
                        column: x => x.member_id,
                        principalTable: "hackathon_members",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "participants_team_id_fkey",
                        column: x => x.team_id,
                        principalTable: "teams",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "scores",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false, defaultValueSql: "gen_random_uuid()"),
                    team_id = table.Column<Guid>(type: "uuid", nullable: false),
                    judge_id = table.Column<Guid>(type: "uuid", nullable: false),
                    criterion_id = table.Column<Guid>(type: "uuid", nullable: false),
                    points = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("scores_pkey", x => x.id);
                    table.ForeignKey(
                        name: "scores_criterion_id_fkey",
                        column: x => x.criterion_id,
                        principalTable: "judging_criteria",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "scores_judge_id_fkey",
                        column: x => x.judge_id,
                        principalTable: "hackathon_members",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "scores_team_id_fkey",
                        column: x => x.team_id,
                        principalTable: "teams",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "categories_name_key",
                table: "categories",
                column: "name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "hackathon_members_user_id_hackathon_id_key",
                table: "hackathon_members",
                columns: new[] { "user_id", "hackathon_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_hackathon_members_hackathon_id",
                table: "hackathon_members",
                column: "hackathon_id");

            migrationBuilder.CreateIndex(
                name: "hackathon_tracks_hackathon_id_category_id_key",
                table: "hackathon_tracks",
                columns: new[] { "hackathon_id", "category_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_hackathon_tracks_category_id",
                table: "hackathon_tracks",
                column: "category_id");

            migrationBuilder.CreateIndex(
                name: "hackathons_join_code_key",
                table: "hackathons",
                column: "join_code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_judging_criteria_hackathon_id",
                table: "judging_criteria",
                column: "hackathon_id");

            migrationBuilder.CreateIndex(
                name: "IX_kanban_tasks_assignee_id",
                table: "kanban_tasks",
                column: "assignee_id");

            migrationBuilder.CreateIndex(
                name: "IX_kanban_tasks_team_id",
                table: "kanban_tasks",
                column: "team_id");

            migrationBuilder.CreateIndex(
                name: "IX_notifications_hackathon_id",
                table: "notifications",
                column: "hackathon_id");

            migrationBuilder.CreateIndex(
                name: "IX_notifications_sender_id",
                table: "notifications",
                column: "sender_id");

            migrationBuilder.CreateIndex(
                name: "IX_notifications_target_team_id",
                table: "notifications",
                column: "target_team_id");

            migrationBuilder.CreateIndex(
                name: "IX_participants_team_id",
                table: "participants",
                column: "team_id");

            migrationBuilder.CreateIndex(
                name: "IX_schedules_hackathon_id",
                table: "schedules",
                column: "hackathon_id");

            migrationBuilder.CreateIndex(
                name: "IX_scores_criterion_id",
                table: "scores",
                column: "criterion_id");

            migrationBuilder.CreateIndex(
                name: "IX_scores_judge_id",
                table: "scores",
                column: "judge_id");

            migrationBuilder.CreateIndex(
                name: "scores_team_id_judge_id_criterion_id_key",
                table: "scores",
                columns: new[] { "team_id", "judge_id", "criterion_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_teams_hackathon_id",
                table: "teams",
                column: "hackathon_id");

            migrationBuilder.CreateIndex(
                name: "IX_teams_track_id",
                table: "teams",
                column: "track_id");

            migrationBuilder.CreateIndex(
                name: "users_email_key",
                table: "users",
                column: "email",
                unique: true);

            migrationBuilder.Sql(@"
                CREATE OR REPLACE FUNCTION fn_auto_close_team_search()
                RETURNS TRIGGER AS $$
                DECLARE
                    v_target_team_id UUID;
                    v_current_count INT;
                    v_max_members INT;
                BEGIN
                    IF TG_OP = 'DELETE' THEN
                        v_target_team_id := OLD.team_id;
                    ELSE
                        v_target_team_id := NEW.team_id;
                    END IF;

                    IF v_target_team_id IS NULL THEN
                        RETURN NULL;
                    END IF;

                    SELECT COUNT(*) INTO v_current_count
                    FROM participants
                    WHERE team_id = v_target_team_id;

                    SELECT h.max_team_members INTO v_max_members
                    FROM teams t
                    JOIN hackathons h ON t.hackathon_id = h.id
                    WHERE t.id = v_target_team_id;

                    IF v_current_count >= v_max_members THEN
                        UPDATE teams 
                        SET is_looking_for_members = FALSE 
                        WHERE id = v_target_team_id;
                    END IF;

                    RETURN NULL; 
                END;
                $$ LANGUAGE plpgsql;

                CREATE TRIGGER trg_check_team_capacity
                AFTER INSERT OR UPDATE OF team_id OR DELETE ON participants
                FOR EACH ROW
                EXECUTE FUNCTION fn_auto_close_team_search();
            ");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "kanban_tasks");

            migrationBuilder.DropTable(
                name: "notifications");

            migrationBuilder.DropTable(
                name: "participants");

            migrationBuilder.DropTable(
                name: "schedules");

            migrationBuilder.DropTable(
                name: "scores");

            migrationBuilder.DropTable(
                name: "judging_criteria");

            migrationBuilder.DropTable(
                name: "hackathon_members");

            migrationBuilder.DropTable(
                name: "teams");

            migrationBuilder.DropTable(
                name: "users");

            migrationBuilder.DropTable(
                name: "hackathon_tracks");

            migrationBuilder.DropTable(
                name: "categories");

            migrationBuilder.DropTable(
                name: "hackathons");
        }
    }
}
