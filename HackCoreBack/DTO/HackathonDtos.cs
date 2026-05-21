using System.ComponentModel.DataAnnotations;
using HackCoreBack.Models;

namespace HackCoreBack.DTOs
{
    // Віртуальний статус для відображення на Front-end
    public enum HackathonLifecycleStatus
    {
        Upcoming,
        InProgress,
        Completed
    }

    // DTO для списку хакатонів (Картка 1)
    public class HackathonCardDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = null!;
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public int ParticipantsCount { get; set; }
        public string UserRole { get; set; } = null!; // Admin, Manager, Participant
        public HackathonLifecycleStatus Status { get; set; }
    }

    // DTO для модального вікна (Детальна інформація)
    public class HackathonDetailDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = null!;
        public string? Description { get; set; }
        public string ThemeColorHex { get; set; } = null!;
        public string UserRole { get; set; } = null!;
        public HackathonLifecycleStatus Status { get; set; }
        public string JoinCode { get; set; } = null!;
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public int AllocatedCodingDays { get; set; }
        public int AllocatedCodingHours { get; set; }
        public int MaxTeams { get; set; }
        public int MaxTeamMembers { get; set; }
        public bool AreResultsPublished { get; set; }
        public int ParticipantsCount { get; set; }
    }

    // DTO для створення хакатону
    public class HackathonCreateDto
    {
        [Required, MaxLength(200)]
        public string Name { get; set; } = null!;

        public string? Description { get; set; }

        [Required, MaxLength(7)]
        public string ThemeColorHex { get; set; } = "#00FF66";

        [Required]
        public DateTime StartDate { get; set; }

        [Required]
        public DateTime EndDate { get; set; }

        [Range(0, 30)]
        public int AllocatedCodingDays { get; set; }

        [Range(0, 23)]
        public int AllocatedCodingHours { get; set; }

        [Required, Range(1, 1000)]
        public int MaxTeams { get; set; }

        [Required, Range(1, 50)]
        public int MaxTeamMembers { get; set; }
    }

    public class HackathonEnterDto
    {
        [Required, StringLength(10, MinimumLength = 10)]
        public string JoinCode { get; set; } = null!;
    }
}