using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace HackCoreBack.DTOs
{
    // ==========================================
    // TRACKS DTOs
    // ==========================================

    /// <summary>
    /// DTO для виводу інформації про трек (Read)
    /// </summary>
    public class TrackDto
    {
        public Guid Id { get; set; }

        // Береться з прив'язаної Category.Name
        public string Name { get; set; } = null!;

        public string? QualificationGuidelines { get; set; }
        public string? MainTaskGuidelines { get; set; }
        public DateTime? QualificationDeadline { get; set; }
    }

    /// <summary>
    /// DTO для створення нового треку з модалки (Write)
    /// </summary>
    public class CreateTrackDto
    {
        [Required, MaxLength(100)]
        public string Name { get; set; } = null!;
    }

    /// <summary>
    /// DTO для редагування імені існуючого треку (Write)
    /// </summary>
    public class UpdateTrackNameDto
    {
        [Required, MaxLength(100)]
        public string Name { get; set; } = null!;
    }

    /// <summary>
    /// DTO для збереження Markdown-гайдлайнів та дедлайну (Write)
    /// </summary>
    public class UpdateTrackGuidelinesDto
    {
        // Не ставимо [Required], бо організатор може зберегти пусті поля, якщо ще не дописав
        public string? QualificationGuidelines { get; set; }
        public string? MainTaskGuidelines { get; set; }
        public DateTime? QualificationDeadline { get; set; }
    }


    // ==========================================
    // SCHEDULE DTOs
    // ==========================================

    /// <summary>
    /// DTO для виводу події у таймлайні (Read)
    /// </summary>
    public class ScheduleEventDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = null!;
        public string? Description { get; set; }

        // Рекомендую віддавати EventType як рядок ("General", "Deadline" тощо)
        // Це легко робиться через .ToString() або налаштування JsonStringEnumConverter
        public string EventType { get; set; } = null!;

        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public int Order { get; set; }
    }

    /// <summary>
    /// DTO для створення та редагування події (Write)
    /// </summary>
    public class SaveScheduleEventDto
    {
        [Required, MaxLength(150)]
        public string Title { get; set; } = null!;

        [MaxLength(500)]
        public string? Description { get; set; }

        [Required]
        public string EventType { get; set; } = null!;

        [Required]
        public DateTime StartTime { get; set; }

        [Required]
        public DateTime EndTime { get; set; }

        // Додаємо Order, щоб при створенні події одразу задати їй позицію в кінці або на потрібному місці
        public int Order { get; set; }
    }

    /// <summary>
    /// Окреме DTO для масового оновлення порядку подій після Drag & Drop (Write)
    /// </summary>
    public class UpdateScheduleOrderDto
    {
        public Guid EventId { get; set; }
        public int NewOrder { get; set; }
    }

    /// <summary>
    /// Обгортка для відправки масиву змінених порядків
    /// </summary>
    public class ReorderScheduleDto
    {
        [Required]
        public List<UpdateScheduleOrderDto> Orders { get; set; } = new();
    }
}