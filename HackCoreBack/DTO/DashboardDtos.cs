using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace HackCoreBack.DTOs
{
    public class ParticipantDashboardDto
    {
        public int CurrentStage { get; set; } 
        public string HackathonName { get; set; } = null!;
        public string? TrackName { get; set; }
        public string? QualificationGuidelines { get; set; }
        public DateTime? QualificationDeadline { get; set; }
        public bool QualificationSubmitted { get; set; }
        public string? QualificationLink { get; set; }
        public string? TeamStatus { get; set; } 
        public bool IsCheckedIn { get; set; } 
        public bool IsTimerRunning { get; set; } 
        public DateTime? TimerEndTime { get; set; } 
        public DashboardTeamProgressDto? TeamProgress { get; set; }
        public List<DashboardTaskDto> PriorityTasks { get; set; } = new(); 
        public DashboardAnnouncementDto? LatestAnnouncement { get; set; }
        public DashboardNextEventDto? NextEvent { get; set; }
        public int TimerRemainingSeconds { get; set; } 
    }

    public class DashboardTeamProgressDto
    {
        public int ToDo { get; set; }
        public int InProgress { get; set; }
        public int Done { get; set; }
        public int Dropped { get; set; }
    }

    public class DashboardTaskDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = null!;
        public string Status { get; set; } = null!; 
    }

    public class DashboardAnnouncementDto
    {
        public string? Title { get; set; } 
        public string Message { get; set; } = null!;
    }

    public class DashboardNextEventDto
    {
        public string Name { get; set; } = null!; 
        public DateTime Time { get; set; } 
        public string? Location { get; set; } 
    }

    public class SubmitQualificationDto
    {
        [Required]
        [Url(ErrorMessage = "Please provide a valid URL (e.g., GitHub repository or Live Demo)")]
        [MaxLength(1000)]
        public string QualificationLink { get; set; } = null!;
    }
}