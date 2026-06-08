using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;

namespace HackCoreBack.Models;

public partial class DbConfig : Microsoft.EntityFrameworkCore.DbContext
{
    public DbConfig()
    {
    }

    public DbConfig(DbContextOptions<DbConfig> options)
        : base(options)
    {
    }

    public virtual DbSet<Category> Categories { get; set; }

    public virtual DbSet<Hackathon> Hackathons { get; set; }

    public virtual DbSet<HackathonMember> HackathonMembers { get; set; }

    public virtual DbSet<HackathonTrack> HackathonTracks { get; set; }

    public virtual DbSet<JudgeFeedback> JudgeFeedbacks { get; set; }

    public virtual DbSet<JudgingCriterion> JudgingCriteria { get; set; }

    public virtual DbSet<KanbanTask> KanbanTasks { get; set; }

    public virtual DbSet<Notification> Notifications { get; set; }

    public virtual DbSet<Participant> Participants { get; set; }

    public virtual DbSet<Schedule> Schedules { get; set; }

    public virtual DbSet<Score> Scores { get; set; }

    public virtual DbSet<Team> Teams { get; set; }

    public virtual DbSet<TeamJoinRequest> TeamJoinRequests { get; set; }

    public virtual DbSet<User> Users { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder
            .HasPostgresEnum<EventType>(name: "enm_event_type")
            .HasPostgresEnum<MemberRole>(name: "enm_member_role")
            .HasPostgresEnum<NotificationType>(name: "enm_notification_type")
            .HasPostgresEnum<KanbanTaskStatus>(name: "enm_task_status")
            .HasPostgresEnum<TeamStatus>(name: "enm_team_status")
            .HasPostgresEnum<TimerStatus>(name: "enm_timer_status")
            .HasPostgresEnum<RequestStatus>(name: "enm_request_status")
            .HasPostgresEnum<RequestSender>(name: "enm_request_sender");

        modelBuilder.Entity<Category>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("categories_pkey");

            entity.ToTable("categories");

            entity.HasIndex(e => e.Name, "categories_name_key").IsUnique();

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");
            entity.Property(e => e.Name)
                .HasMaxLength(100)
                .HasColumnName("name");
        });

        modelBuilder.Entity<Hackathon>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("hackathons_pkey");

            entity.ToTable("hackathons");

            entity.HasIndex(e => e.JoinCode, "hackathons_join_code_key").IsUnique();

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");
            entity.Property(e => e.ActiveFreezeTime).HasColumnName("active_freeze_time");
            entity.Property(e => e.AllocatedCodingMinutes)
                .HasDefaultValue(1440)
                .HasColumnName("allocated_coding_minutes");
            entity.Property(e => e.AreResultsPublished).HasColumnName("are_results_published");
            entity.Property(e => e.Description).HasColumnName("description");
            entity.Property(e => e.EndDate).HasColumnName("end_date");
            entity.Property(e => e.JoinCode)
                .HasMaxLength(10)
                .HasColumnName("join_code");
            entity.Property(e => e.LogoUrl).HasColumnName("logo_url");
            entity.Property(e => e.MaxTeamMembers).HasColumnName("max_team_members");
            entity.Property(e => e.MaxTeams).HasColumnName("max_teams");
            entity.Property(e => e.Name)
                .HasMaxLength(200)
                .HasColumnName("name");
            entity.Property(e => e.PausedRemainingSeconds).HasColumnName("paused_remaining_seconds");
            entity.Property(e => e.StartDate).HasColumnName("start_date");
            entity.Property(e => e.ThemeColorHex)
                .HasMaxLength(7)
                .HasDefaultValueSql("'#000000'::character varying")
                .HasColumnName("theme_color_hex");
            entity.Property(e => e.CodingTimerStatus)
                .HasColumnName("coding_timer_status")
                .HasColumnType("enm_timer_status")
                .HasDefaultValueSql("'not_started'::enm_timer_status");
            entity.Property(e => e.CreatorId)
                .HasColumnName("creator_id");
        });

        modelBuilder.Entity<HackathonMember>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("hackathon_members_pkey");

            entity.ToTable("hackathon_members");

            entity.HasIndex(e => new { e.UserId, e.HackathonId }, "hackathon_members_user_id_hackathon_id_key").IsUnique();

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");
            entity.Property(e => e.HackathonId).HasColumnName("hackathon_id");
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.Role)
                .HasColumnName("role")
                .HasColumnType("enm_member_role"); 

            entity.HasOne(d => d.Hackathon).WithMany(p => p.HackathonMembers)
                .HasForeignKey(d => d.HackathonId)
                .HasConstraintName("hackathon_members_hackathon_id_fkey");

            entity.HasOne(d => d.User).WithMany(p => p.HackathonMembers)
                .HasForeignKey(d => d.UserId)
                .HasConstraintName("hackathon_members_user_id_fkey");
        });

        modelBuilder.Entity<HackathonTrack>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("hackathon_tracks_pkey");

            entity.ToTable("hackathon_tracks");

            entity.HasIndex(e => new { e.HackathonId, e.CategoryId }, "hackathon_tracks_hackathon_id_category_id_key").IsUnique();

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");
            entity.Property(e => e.CategoryId).HasColumnName("category_id");
            entity.Property(e => e.HackathonId).HasColumnName("hackathon_id");
            entity.Property(e => e.MainTaskGuidelines).HasColumnName("main_task_guidelines");
            entity.Property(e => e.QualificationGuidelines).HasColumnName("qualification_guidelines");
            entity.Property(e => e.QualificationDeadline).HasColumnName("qualification_deadline");

            entity.HasOne(d => d.Category).WithMany(p => p.HackathonTracks)
                .HasForeignKey(d => d.CategoryId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("hackathon_tracks_category_id_fkey");

            entity.HasOne(d => d.Hackathon).WithMany(p => p.HackathonTracks)
                .HasForeignKey(d => d.HackathonId)
                .HasConstraintName("hackathon_tracks_hackathon_id_fkey");
        });

        modelBuilder.Entity<JudgeFeedback>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("judge_feedbacks_pkey");
            entity.ToTable("judge_feedbacks");

            entity.HasIndex(e => new { e.TeamId, e.JudgeId }, "judge_feedbacks_team_id_judge_id_key").IsUnique();

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");
            entity.Property(e => e.TeamId).HasColumnName("team_id");
            entity.Property(e => e.JudgeId).HasColumnName("judge_id");
            entity.Property(e => e.Comment).HasColumnName("comment");

            entity.HasOne(d => d.Team).WithMany()
                .HasForeignKey(d => d.TeamId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("judge_feedbacks_team_id_fkey");

            entity.HasOne(d => d.Judge).WithMany()
                .HasForeignKey(d => d.JudgeId)
                .OnDelete(DeleteBehavior.Restrict) 
                .HasConstraintName("judge_feedbacks_judge_id_fkey");
        });

        modelBuilder.Entity<JudgingCriterion>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("judging_criteria_pkey");

            entity.ToTable("judging_criteria");

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");
            entity.Property(e => e.HackathonId).HasColumnName("hackathon_id");
            entity.Property(e => e.TrackId).HasColumnName("track_id"); 
            entity.Property(e => e.MaxPoints)
                .HasDefaultValue(10.0)
                .HasColumnName("max_points");
            entity.Property(e => e.Name)
                .HasMaxLength(100)
                .HasColumnName("name");

            entity.HasOne(d => d.Hackathon).WithMany(p => p.JudgingCriteria)
                .HasForeignKey(d => d.HackathonId)
                .HasConstraintName("judging_criteria_hackathon_id_fkey");

            entity.HasOne(d => d.Track).WithMany()
                .HasForeignKey(d => d.TrackId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("judging_criteria_track_id_fkey");
        });

        modelBuilder.Entity<KanbanTask>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("kanban_tasks_pkey");

            entity.ToTable("kanban_tasks");

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");
            entity.Property(e => e.AssigneeId).HasColumnName("assignee_id");
            entity.Property(e => e.Description).HasColumnName("description");
            entity.Property(e => e.OrderIndex).HasColumnName("order_index");
            entity.Property(e => e.TeamId).HasColumnName("team_id");
            entity.Property(e => e.Title)
                .HasMaxLength(200)
                .HasColumnName("title");
            entity.Property(e => e.Status)
                 .HasColumnName("status")
                 .HasColumnType("enm_task_status")
                 .HasDefaultValueSql("'to_do'::enm_task_status");

            entity.HasOne(d => d.Assignee).WithMany(p => p.KanbanTasks)
                .HasForeignKey(d => d.AssigneeId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("kanban_tasks_assignee_id_fkey");

            entity.HasOne(d => d.Team).WithMany(p => p.KanbanTasks)
                .HasForeignKey(d => d.TeamId)
                .HasConstraintName("kanban_tasks_team_id_fkey");
        });

        modelBuilder.Entity<Notification>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("notifications_pkey");

            entity.ToTable("notifications");

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnName("created_at");
            entity.Property(e => e.HackathonId).HasColumnName("hackathon_id");
            entity.Property(e => e.IsResolved).HasColumnName("is_resolved");
            entity.Property(e => e.Message).HasColumnName("message");
            entity.Property(e => e.SenderId).HasColumnName("sender_id");
            entity.Property(e => e.Tag)
                .HasMaxLength(100)
                .HasColumnName("tag");
            entity.Property(e => e.TargetTeamId).HasColumnName("target_team_id");
            entity.Property(e => e.Type)
                 .HasColumnName("type")
                 .HasColumnType("enm_notification_type"); 

            entity.HasOne(d => d.Hackathon).WithMany(p => p.Notifications)
                .HasForeignKey(d => d.HackathonId)
                .HasConstraintName("notifications_hackathon_id_fkey");

            entity.HasOne(d => d.Sender).WithMany(p => p.Notifications)
                .HasForeignKey(d => d.SenderId)
                .HasConstraintName("notifications_sender_id_fkey");

            entity.HasOne(d => d.TargetTeam).WithMany(p => p.Notifications)
                .HasForeignKey(d => d.TargetTeamId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("notifications_target_team_id_fkey");
        });

        modelBuilder.Entity<Participant>(entity =>
        {
            entity.HasKey(e => e.MemberId).HasName("participants_pkey");

            entity.ToTable("participants");

            entity.Property(e => e.MemberId)
                .ValueGeneratedNever()
                .HasColumnName("member_id");
            entity.Property(e => e.Description).HasColumnName("description");
            entity.Property(e => e.IsPresent).HasColumnName("is_present");
            entity.Property(e => e.RoleInTeam)
                .HasMaxLength(100)
                .HasColumnName("role_in_team");
            entity.Property(e => e.Skills)
                .HasDefaultValueSql("'[]'::jsonb")
                .HasColumnType("jsonb")
                .HasColumnName("skills");
            entity.Property(e => e.TeamId).HasColumnName("team_id");

            entity.HasOne(d => d.Member).WithOne(p => p.Participant)
                .HasForeignKey<Participant>(d => d.MemberId)
                .HasConstraintName("participants_member_id_fkey");

            entity.HasOne(d => d.Team).WithMany(p => p.Participants)
                .HasForeignKey(d => d.TeamId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("participants_team_id_fkey");
        });

        modelBuilder.Entity<Schedule>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("schedules_pkey");

            entity.ToTable("schedules");

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");
            entity.Property(e => e.Description).HasColumnName("description");
            entity.Property(e => e.EndTime).HasColumnName("end_time");
            entity.Property(e => e.HackathonId).HasColumnName("hackathon_id");
            entity.Property(e => e.StartTime).HasColumnName("start_time");
            entity.Property(e => e.Title)
                .HasMaxLength(150)
                .HasColumnName("title");
            entity.Property(e => e.EventType)
                .HasColumnName("event_type")
                .HasColumnType("enm_event_type")
                .HasDefaultValueSql("'general'::enm_event_type");
            entity.Property(e => e.Order).HasColumnName("order");

            entity.HasOne(d => d.Hackathon).WithMany(p => p.Schedules)
                .HasForeignKey(d => d.HackathonId)
                .HasConstraintName("schedules_hackathon_id_fkey");
        });

        modelBuilder.Entity<Score>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("scores_pkey");

            entity.ToTable("scores");

            entity.HasIndex(e => new { e.TeamId, e.JudgeId, e.CriterionId }, "scores_team_id_judge_id_criterion_id_key").IsUnique();

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");
            entity.Property(e => e.CriterionId).HasColumnName("criterion_id");
            entity.Property(e => e.JudgeId).HasColumnName("judge_id");
            entity.Property(e => e.Points).HasColumnName("points");
            entity.Property(e => e.TeamId).HasColumnName("team_id");

            entity.HasOne(d => d.Criterion).WithMany(p => p.Scores)
                .HasForeignKey(d => d.CriterionId)
                .HasConstraintName("scores_criterion_id_fkey");

            entity.HasOne(d => d.Judge).WithMany(p => p.Scores)
                .HasForeignKey(d => d.JudgeId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("scores_judge_id_fkey");

            entity.HasOne(d => d.Team).WithMany(p => p.Scores)
                .HasForeignKey(d => d.TeamId)
                .HasConstraintName("scores_team_id_fkey");
        });

        modelBuilder.Entity<Team>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("teams_pkey");

            entity.ToTable("teams");

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");
            entity.Property(e => e.HackathonId).HasColumnName("hackathon_id");
            entity.Property(e => e.IsLookingForMembers)
                .HasDefaultValue(true)
                .HasColumnName("is_looking_for_members");
            entity.Property(e => e.Name)
                .HasMaxLength(150)
                .HasColumnName("name");
            entity.Property(e => e.QualificationLink).HasColumnName("qualification_link");
            entity.Property(e => e.TrackId).HasColumnName("track_id");
            entity.Property(e => e.Status)
                .HasColumnName("status")
                .HasColumnType("enm_team_status") 
                .HasDefaultValueSql("'pending'::enm_team_status");
            entity.Property(e => e.Links)
                .HasColumnName("project_links")
                .HasColumnType("jsonb")
                .HasDefaultValueSql("'{}'::jsonb");
            entity.Property(e => e.LookingForSkills)
                .HasColumnName("looking_for_skills")
                .HasColumnType("jsonb")
                .HasDefaultValueSql("'[]'::jsonb");
            entity.Property(e => e.Description)
                .HasColumnName("description");

            entity.HasOne(d => d.Hackathon).WithMany(p => p.Teams)
                .HasForeignKey(d => d.HackathonId)
                .HasConstraintName("teams_hackathon_id_fkey");

            entity.HasOne(d => d.Track).WithMany(p => p.Teams)
                .HasForeignKey(d => d.TrackId)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("teams_track_id_fkey");
        });

        modelBuilder.Entity<TeamJoinRequest>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("team_join_requests_pkey");

            entity.ToTable("team_join_requests");

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");

            entity.Property(e => e.TeamId).HasColumnName("team_id");
            entity.Property(e => e.MemberId).HasColumnName("member_id");
            entity.Property(e => e.Message).HasColumnName("message");

            entity.Property(e => e.Status)
                .HasColumnName("status")
                .HasColumnType("enm_request_status")
                .HasDefaultValue(RequestStatus.Pending);

            entity.Property(e => e.SenderType)
                .HasColumnName("sender_type")
                .HasColumnType("enm_request_sender");

            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnName("created_at");

            entity.HasOne(d => d.Team)
                .WithMany(p => p.TeamJoinRequests)
                .HasForeignKey(d => d.TeamId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("team_join_requests_team_id_fkey");

            entity.HasOne(d => d.Member)
                .WithMany(p => p.TeamJoinRequests)
                .HasForeignKey(d => d.MemberId)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("team_join_requests_member_id_fkey");
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("users_pkey");

            entity.ToTable("users");

            entity.HasIndex(e => e.Email, "users_email_key").IsUnique();

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");
            entity.Property(e => e.Birthday).HasColumnName("birthday");
            entity.Property(e => e.Email)
                .HasMaxLength(255)
                .HasColumnName("email");
            entity.Property(e => e.FirstName)
                .HasMaxLength(100)
                .HasColumnName("first_name");
            entity.Property(e => e.LastName)
                .HasMaxLength(100)
                .HasColumnName("last_name");
            entity.Property(e => e.PasswordHash)
                .HasMaxLength(255)
                .HasColumnName("password_hash");
            entity.Property(e => e.PhoneNumber)
                .HasMaxLength(30)
                .HasColumnName("phone_number");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
