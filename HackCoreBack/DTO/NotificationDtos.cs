using System;
using System.ComponentModel.DataAnnotations;

namespace HackCoreBack.DTOs
{
    // HELP REQUESTS 

    public class HelpRequestDto
    {
        public Guid Id { get; set; } 
        public Guid TeamId { get; set; }
        public string TeamName { get; set; } = null!; 

        public string Message { get; set; } = null!; 
        public bool IsResolved { get; set; }
        public DateTime CreatedAt { get; set; } 
    }

    // ANNOUNCEMENTS 

    public class AnnouncementDto
    {
        public Guid Id { get; set; }
        public string? Tag { get; set; } 
        public string Message { get; set; } = null!;
        public DateTime CreatedAt { get; set; }
        public string SenderName { get; set; } = null!;
        public Guid? TargetTeamId { get; set; }
        public string? TargetTeamName { get; set; }
    }

    public class SendAnnouncementDto
    {
        [MaxLength(100)]
        public string? Tag { get; set; } 

        [Required, MaxLength(1000)]
        public string Message { get; set; } = null!; 
        public Guid? TargetTeamId { get; set; }
    }

    // INFO & HELP 

    public class ParticipantAnnouncementDto
    {
        public Guid Id { get; set; }
        public string Message { get; set; } = null!;
        public DateTime Timestamp { get; set; }
        public bool IsImportant { get; set; }
    }

    public class CreateHelpRequestDto
    {
        [Required, MaxLength(1000)]
        public string Message { get; set; } = null!;
    }

    public class ParticipantHelpRequestDto
    {
        public Guid Id { get; set; }
        public string Message { get; set; } = null!;
        public DateTime Timestamp { get; set; }
        public bool IsResolved { get; set; }
    }

    public class ParticipantNotificationDto
    {
        public Guid Id { get; set; }
        public string Message { get; set; } = null!;
        public DateTime Timestamp { get; set; }
        public string Type { get; set; } = null!;
        public bool IsResolved { get; set; } 
        public bool IsImportant { get; set; }
        public string? Tag { get; set; } 
    }
}