using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using HackCoreBack.Models; // Твій простір імен з моделями

namespace HackCoreBack.DTOs
{
    // ==========================================
    // 1. DTO для виводу даних (Read Models / GET)
    // ==========================================

    /// <summary>
    /// DTO для учасника в списку команди (в розгорнутому акордеоні)
    /// </summary>
    public class TeamMemberDto
    {
        public Guid MemberId { get; set; }
        public string Name { get; set; } = null!; // User.FirstName + " " + User.LastName
        public string Email { get; set; } = null!; // User.Email
        public string? RoleInTeam { get; set; } // Participant.RoleInTeam
        public string AvatarInitial { get; set; } = null!; // Беремо першу літеру Name на бекенді
        public List<string> Skills { get; set; } = new(); // Десеріалізований Participant.Skills
        public bool IsPresent { get; set; } // Participant.IsPresent
        public string? PhoneNumber { get; set; } // <--- ДОДАТИ ЦЕ
    }

    /// <summary>
    /// DTO для самої команди (згорнутий і розгорнутий вигляд)
    /// </summary>
    public class TeamSummaryDto
    {
        public Guid Id { get; set; } // Team.Id
        public string Name { get; set; } = null!; // Team.Name
        public string TrackName { get; set; } = null!; // Category.Name (через HackathonTrack)

        // Використовуємо твій enum TeamStatus (pending, approved, rejected)
        public string Status { get; set; }

        // Для бейджа RecruitmentStatus (Шукає людей чи укомплектована)
        public bool IsLookingForMembers { get; set; } // Team.IsLookingForMembers

        public int MembersCount { get; set; } // Кількість учасників
        public int MaxMembers { get; set; } // Hackathon.MaxTeamMembers
        public int CheckedInCount { get; set; } // Кількість учасників, де IsPresent == true

        public string? QualificationLink { get; set; } // Team.QualificationLink

        public List<TeamMemberDto> Members { get; set; } = new();
    }

    /// <summary>
    /// DTO для вкладки "Одинаки" (Lone Wolves)
    /// </summary>
    public class LoneWolfDto
    {
        public Guid MemberId { get; set; } // Participant.MemberId
        public string Name { get; set; } = null!; // User.FirstName + User.LastName
        public string Email { get; set; } = null!; // User.Email
        public string? Description { get; set; } // Participant.Description
        public string AvatarInitial { get; set; } = null!;
        public List<string> Skills { get; set; } = new(); // Десеріалізований Participant.Skills
        public string? PhoneNumber { get; set; } // <--- ДОДАТИ ЦЕ    
    }


    // ==========================================
    // 2. DTO для зміни даних (Write Models / PUT, PATCH, POST)
    // ==========================================

    /// <summary>
    /// DTO для зміни статусу команди організатором (Approve/Reject/Pending)
    /// </summary>
    public class UpdateTeamStatusDto
    {
        [Required]
        public string Status { get; set; } = null!;
    }

    /// <summary>
    /// DTO для чек-іну користувача організатором
    /// </summary>
    public class UpdateCheckInStatusDto
    {
        [Required]
        public bool IsPresent { get; set; }
    }
}