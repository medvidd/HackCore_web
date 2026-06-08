using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace HackCoreBack.DTOs
{
    // ==========================================
    // 1. FIND A TEAM (Вкладка для Lone Wolf)
    // ==========================================

    /// <summary>
    /// Картка команди у загальному списку пошуку
    /// </summary>
    public class TeamHubCardDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = null!;
        public string TrackName { get; set; } = null!; // Назва категорії/треку
        public int MemberCount { get; set; }
        public int MaxMembers { get; set; }
        public string? Description { get; set; }
        public List<string> LookingForSkills { get; set; } = new();
    }

    /// <summary>
    /// Створення запиту на вступ до команди
    /// </summary>
    public class CreateJoinRequestDto
    {
        [Required]
        public Guid TeamId { get; set; }

        [MaxLength(1000)]
        public string? Message { get; set; }
    }


    // ==========================================
    // 2. MY REQUESTS (Вкладка для Lone Wolf)
    // ==========================================

    /// <summary>
    /// Надісланий користувачем запит до команди
    /// </summary>
    public class SentRequestDto
    {
        public Guid Id { get; set; } // ID запиту
        public Guid TeamId { get; set; }
        public string TeamName { get; set; } = null!;
        public string Status { get; set; } = null!; // pending, approved_by_captain, rejected, canceled
        public string? Message { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    /// <summary>
    /// Отримане користувачем запрошення від команди
    /// </summary>
    public class TeamInvitationDto
    {
        public Guid Id { get; set; } // ID запиту
        public Guid TeamId { get; set; }
        public string TeamName { get; set; } = null!;
        public string TeamCaptain { get; set; } = null!; // Ім'я капітана
        public string? Message { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    /// <summary>
    /// Комплексний об'єкт для вкладки "My Requests"
    /// </summary>
    public class MyMatchmakingRequestsDto
    {
        public List<TeamInvitationDto> Invitations { get; set; } = new();
        public List<SentRequestDto> Sent { get; set; } = new();
    }


    // ==========================================
    // 3. FELLOW HACKERS / FIND MEMBERS
    // ==========================================

    /// <summary>
    /// Картка профілю вільного хакера (Lone Wolf)
    /// </summary>
    public class HackerProfileCardDto
    {
        public Guid MemberId { get; set; }
        public string FirstName { get; set; } = null!;
        public string LastName { get; set; } = null!;
        public string Email { get; set; } = null!;
        public string? PhoneNumber { get; set; }
        public DateOnly? Birthday { get; set; }
        public List<string> Skills { get; set; } = new();
        public string Description { get; set; } = "";
    }


    // ==========================================
    // 4. JOIN REQUESTS (Для капітана у "My Team")
    // ==========================================

    /// <summary>
    /// Вхідна заявка від хакера, яку бачить капітан
    /// </summary>
    public class IncomingJoinRequestDto
    {
        public Guid Id { get; set; } // ID запиту
        public Guid MemberId { get; set; } // ID учасника-кандидата
        public string UserName { get; set; } = null!; // FirstName + LastName
        public string UserEmail { get; set; } = null!;
        public string? UserPhoneNumber { get; set; }
        public DateOnly? UserBirthday { get; set; }
        public List<string> UserSkills { get; set; } = new();
        public string UserDescription { get; set; } = "";

        public string? Message { get; set; } // Текст повідомлення в заявці ("Hi! I have 3 years of backend experience...")
        public DateTime CreatedAt { get; set; }
    }


    // ==========================================
    // 5. TEAM SETTINGS (Створення/Редагування команди)
    // ==========================================

    /// <summary>
    /// DTO для створення нової команди з Team Hub
    /// </summary>
    public class CreateHubTeamDto
    {
        [Required, MaxLength(150)]
        public string Name { get; set; } = null!;

        [Required]
        public Guid TrackId { get; set; }

        public string Description { get; set; } = "";

        public List<string> LookingForSkills { get; set; } = new();
    }

    /// <summary>
    /// DTO для редагування налаштувань команди капітаном
    /// </summary>
    public class UpdateHubTeamDto
    {
        [Required, MaxLength(150)]
        public string Name { get; set; } = null!;

        [Required]
        public Guid TrackId { get; set; }

        public string Description { get; set; } = "";

        public List<string> LookingForSkills { get; set; } = new();
    }
}