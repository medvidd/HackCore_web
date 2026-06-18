using System.ComponentModel.DataAnnotations;
using HackCoreBack.Models;

namespace HackCoreBack.DTOs
{
    public enum HackathonLifecycleStatus
    {
        Upcoming,
        InProgress,
        Completed
    }

    public class HackathonCardDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = null!;
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public int ParticipantsCount { get; set; }
        public string UserRole { get; set; } = null!; 
        public HackathonLifecycleStatus Status { get; set; }
    }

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

    public class HackathonUpdateSettingsDto
    {
        [Required, MaxLength(200)]
        public string Name { get; set; } = null!;

        public string? Description { get; set; }

        public string? LogoUrl { get; set; }

        [Required, MaxLength(7)]
        public string ThemeColorHex { get; set; } = null!;

        [Required]
        public DateTime StartDate { get; set; }

        [Required]
        public DateTime EndDate { get; set; }

        [Range(0, 30)]
        public int AllocatedCodingDays { get; set; }

        [Required, Range(1, 1000)]
        public int MaxTeams { get; set; }

        [Required, Range(1, 50)]
        public int MaxTeamMembers { get; set; }

        public bool AreResultsPublished { get; set; }
    }

    public class AddCrewMemberDto
    {
        [Required, EmailAddress]
        public string Email { get; set; } = null!;

        [Required]
        public string Role { get; set; } = null!; 
    }

    public class CrewMemberDto
    {
        public string Id { get; set; } = null!;
        public string FirstName { get; set; } = null!;
        public string LastName { get; set; } = null!;
        public string Email { get; set; } = null!;
        public string? PhoneNumber { get; set; } 
        public string Role { get; set; } = null!; 
        public bool IsCreator { get; set; } 
    }

    public class UpdateRoleDto 
    {
        [Required]
        public string Role { get; set; } = null!;
    }
}