using System;
using System.ComponentModel.DataAnnotations;

namespace HackCoreBack.DTOs
{
    // ==========================================
    // 1. HELP REQUESTS (Вхідні запити від команд)
    // ==========================================

    /// <summary>
    /// DTO для відображення картки запиту про допомогу в стрічці організатора (Read)
    /// </summary>
    public class HelpRequestDto
    {
        public Guid Id { get; set; } // Notification.Id

        // Оскільки ми домовилися, що для типу HelpRequest поле TargetTeamId 
        // буде зберігати ID команди, яка потребує допомоги:
        public Guid TeamId { get; set; }
        public string TeamName { get; set; } = null!; // Назва команди, наприклад "Blockchain Squad"

        public string Message { get; set; } = null!; // Текст проблеми
        public bool IsResolved { get; set; } // Для сортування по вкладках Active / Resolved
        public DateTime CreatedAt { get; set; } // Час створення (Angular сам перетворить це у "2 mins ago" за допомогою пайпів)
    }

    // ==========================================
    // 2. ANNOUNCEMENTS (Вихідні оголошення від організаторів)
    // ==========================================

    /// <summary>
    /// DTO для відображення історії надісланих оголошень (Read)
    /// </summary>
    public class AnnouncementDto
    {
        public Guid Id { get; set; }
        public string? Tag { get; set; } // Наприклад, "Lunch Break" або "WiFi Update"
        public string Message { get; set; } = null!;
        public DateTime CreatedAt { get; set; }

        // Хто саме з організаторів відправив (напр. "Sarah Johnson"). 
        // Береться через Sender -> User -> FirstName + LastName
        public string SenderName { get; set; } = null!;

        // Якщо оголошення було таргетованим (відповіддю конкретній команді)
        public Guid? TargetTeamId { get; set; }
        public string? TargetTeamName { get; set; }
    }

    /// <summary>
    /// DTO для відправки нового масового чи таргетованого оголошення організатором (Write)
    /// </summary>
    public class SendAnnouncementDto
    {
        [MaxLength(100)]
        public string? Tag { get; set; } // Опціональний заголовок/тег (на макеті він опціональний)

        [Required, MaxLength(1000)]
        public string Message { get; set; } = null!; // Сам текст повідомлення

        // Якщо null - повідомлення летить усім учасникам (Broadcast).
        // Якщо передано ID - це повідомлення летить лише цій команді (Targeted).
        public Guid? TargetTeamId { get; set; }
    }

    // ==========================================
    // 3. INFO & HELP (Для УЧАСНИКІВ)
    // ==========================================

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

    // Додайте це у файл NotificationDtos.cs
    public class ParticipantNotificationDto
    {
        public Guid Id { get; set; }
        public string Message { get; set; } = null!;
        public DateTime Timestamp { get; set; }
        public string Type { get; set; } = null!;
        public bool IsResolved { get; set; } // Для HelpRequest
        public bool IsImportant { get; set; }
        public string? Tag { get; set; } 
    }
}