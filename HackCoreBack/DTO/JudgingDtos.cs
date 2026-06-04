using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace HackCoreBack.DTOs
{
    // ==========================================
    // 1. CRITERIA SETUP (Admin)
    // ==========================================

    /// <summary>
    /// DTO для виводу списку існуючих критеріїв (Read)
    /// </summary>
    public class JudgingCriterionDto
    {
        public Guid Id { get; set; }
        public Guid TrackId { get; set; }
        public string Name { get; set; } = null!;
        public double MaxPoints { get; set; }
    }

    /// <summary>
    /// DTO для створення нового критерію (Write)
    /// </summary>
    public class CreateCriterionDto
    {
        [Required]
        public Guid TrackId { get; set; }

        [Required, MaxLength(100)]
        public string Name { get; set; } = null!;

        [Required, Range(0.5, 100)] // Дозволяємо дробові оцінки, наприклад від 0.5 до 100
        public double MaxPoints { get; set; }
    }


    // ==========================================
    // 2. EVALUATION SHEET (Judge)
    // ==========================================

    /// <summary>
    /// DTO для однієї оцінки за один критерій
    /// </summary>
    public class ScoreDto
    {
        [Required]
        public Guid CriterionId { get; set; }

        [Required, Range(0, 100)]
        public double Points { get; set; }
    }

    /// <summary>
    /// DTO для отримання поточних оцінок команди ВІД конкретного судді (Read)
    /// Використовується, коли суддя (або адмін в режимі View Judge Sheet) відкриває команду.
    /// </summary>
    public class TeamEvaluationDto
    {
        public Guid TeamId { get; set; }
        public Guid JudgeId { get; set; }
        public List<ScoreDto> Scores { get; set; } = new();
        public string? Feedback { get; set; } // Відгук з таблиці JudgeFeedbacks
    }

    /// <summary>
    /// DTO для ЗБЕРЕЖЕННЯ оцінок та відгуку суддею (Write)
    /// </summary>
    public class SaveEvaluationDto
    {
        [Required]
        public Guid TeamId { get; set; }

        [Required]
        public List<ScoreDto> Scores { get; set; } = new();

        [MaxLength(2000)] // Обмеження на довжину коментаря
        public string? Feedback { get; set; }
    }

    /// <summary>
    /// DTO для випадного списку "View Judge Sheet" (тільки для Admin)
    /// </summary>
    public class JudgeInfoDto
    {
        public Guid JudgeId { get; set; } // HackathonMember.Id
        public string Name { get; set; } = null!; // User.FirstName + User.LastName
        public string Role { get; set; } = null!; // Admin або Manager
    }


    // ==========================================
    // 3. LEADERBOARD
    // ==========================================

    /// <summary>
    /// DTO для відображення команди в рейтинговій таблиці (Read)
    /// </summary>
    public class LeaderboardTeamDto
    {
        public Guid TeamId { get; set; }
        public string TeamName { get; set; } = null!;
        public Guid TrackId { get; set; }
        public string TrackName { get; set; } = null!;

        // Середнє арифметичне балів від усіх суддів, які оцінили команду
        public double RawAverage { get; set; }

        // Наразі ми відмовились від таблиці штрафів/бонусів у БД, 
        // тому FinalScore буде дорівнювати RawAverage. 
        // Але ми залишаємо обидва поля в DTO, щоб фронтенд працював без помилок 
        // і ми мали місце для маневру в майбутньому (напр. пряме редагування FinalScore).
        public double FinalScore { get; set; }

        // Корисно для організаторів: скільки суддів вже оцінили цю команду
        public int EvaluatedByJudgesCount { get; set; }
    }
}