using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace HackCoreBack.DTOs
{
    // ==========================================
    // 1. DTO для виводу даних (Read Models / GET)
    // ==========================================

    /// <summary>
    /// Головний DTO, який віддає весь стан для Participant Dashboard.
    /// Заповнюється частково, залежно від значення CurrentStage.
    /// </summary>
    public class ParticipantDashboardDto
    {
        // --- Базові дані ---
        public int CurrentStage { get; set; } // 1, 2, 3 або 4
        public string HackathonName { get; set; } = null!;

        // --- Стадія 2 & 3: Кваліфікація та Перевірка ---
        public string? TrackName { get; set; }
        public string? QualificationGuidelines { get; set; }
        public DateTime? QualificationDeadline { get; set; }
        public bool QualificationSubmitted { get; set; }
        public string? QualificationLink { get; set; }

        // --- Стадія 3: Чек-ліст ---
        public string? TeamStatus { get; set; } // "Pending", "Approved", "Rejected"
        public bool IsCheckedIn { get; set; } // Participant.IsPresent
        public bool IsTimerRunning { get; set; } // Відштовхується від Hackathon.CodingTimerStatus

        // --- Стадія 4: Активний Хакатон ---
        public DateTime? TimerEndTime { get; set; } // Розраховується на основі розкладу або таймера хакатону
        public DashboardTeamProgressDto? TeamProgress { get; set; }
        public List<DashboardTaskDto> PriorityTasks { get; set; } = new(); // Заміна Deliverables (беремо з Kanban)
        public DashboardAnnouncementDto? LatestAnnouncement { get; set; }
        public DashboardNextEventDto? NextEvent { get; set; }
        public int TimerRemainingSeconds { get; set; } 
    }

    /// <summary>
    /// Статистика команди по завданнях (Канбан)
    /// </summary>
    public class DashboardTeamProgressDto
    {
        public int ToDo { get; set; }
        public int InProgress { get; set; }
        public int Done { get; set; }
        public int Dropped { get; set; }
    }

    /// <summary>
    /// Актуальні незавершені завдання команди (для UI-блоку, що замінив Deliverables)
    /// </summary>
    public class DashboardTaskDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = null!;
        public string Status { get; set; } = null!; // "ToDo", "InProgress"
    }

    /// <summary>
    /// Останнє оголошення від організаторів
    /// </summary>
    public class DashboardAnnouncementDto
    {
        public string? Title { get; set; } // Поле Tag з Notification
        public string Message { get; set; } = null!;
    }

    /// <summary>
    /// Найближча подія з розкладу
    /// </summary>
    public class DashboardNextEventDto
    {
        public string Name { get; set; } = null!; // Title з Schedule
        public DateTime Time { get; set; } // StartTime з Schedule
        public string? Location { get; set; } // Будемо брати з Description, якщо є
    }


    // ==========================================
    // 2. DTO для зміни даних (Write Models / POST, PUT)
    // ==========================================

    /// <summary>
    /// DTO для відправки лінки на виконане кваліфікаційне завдання (Стадія 2)
    /// </summary>
    public class SubmitQualificationDto
    {
        [Required]
        [Url(ErrorMessage = "Please provide a valid URL (e.g., GitHub repository or Live Demo)")]
        [MaxLength(1000)]
        public string QualificationLink { get; set; } = null!;
    }
}