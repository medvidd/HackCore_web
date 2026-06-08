using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace HackCoreBack.DTOs
{
    // ==========================================
    // 1. DTO для виводу даних (Read Models / GET)
    // ==========================================

    /// <summary>
    /// Комплексне DTO, яке віддає всі необхідні дані для початкового завантаження сторінки Workspace Board
    /// </summary>
    public class WorkspaceBoardDto
    {
        // Markdown текст завдання (з HackathonTrack)
        public string? MainTaskGuidelines { get; set; }

        public Guid TeamId { get; set; }

        // Посилання проєкту (з поля jsonb у Team)
        public ProjectResourcesDto Resources { get; set; } = new();

        // Всі завдання команди (з KanbanTasks)
        public List<WorkspaceTaskDto> Tasks { get; set; } = new();

        public List<WorkspaceTeamMemberDto> TeamMembers { get; set; } = new();

    }

    /// <summary>
    /// DTO для посилань (Read & Write)
    /// </summary>
    public class ProjectResourcesDto
    {
        [MaxLength(500)]
        [Url(ErrorMessage = "Invalid URL format for GitHub")]
        public string? Github { get; set; }

        [MaxLength(500)]
        [Url(ErrorMessage = "Invalid URL format for Figma")]
        public string? Figma { get; set; }
    }

    /// <summary>
    /// DTO для однієї картки завдання на Kanban дошці (Read)
    /// </summary>
    public class WorkspaceTaskDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = null!;
        public string? Description { get; set; }

        // Рекомендую віддавати статус як рядок ("ToDo", "InProgress", "Done", "Dropped")
        public string Status { get; set; } = null!;
        public int OrderIndex { get; set; }

        // Дані про виконавця (з HackathonMember -> User)
        public Guid? AssigneeId { get; set; }
        public string? AssigneeName { get; set; } // Наприклад "John Doe"
    }

    // ==========================================
    // 2. DTO для зміни даних (Write Models / PUT, POST)
    // ==========================================

    /// <summary>
    /// DTO для створення та редагування завдання (Write)
    /// </summary>
    public class SaveWorkspaceTaskDto
    {
        [Required]
        [MaxLength(200)]
        public string Title { get; set; } = null!;

        [MaxLength(2000)]
        public string? Description { get; set; }

        // ID учасника команди. Якщо null - завдання нінакого не призначено
        public Guid? AssigneeId { get; set; }

        [Required]
        public string Status { get; set; } = null!; // "ToDo", "InProgress", "Done", "Dropped"
    }

    /// <summary>
    /// Окреме DTO для збереження стану після Drag & Drop (Write)
    /// </summary>
    public class UpdateTaskPositionDto
    {
        [Required]
        public Guid TaskId { get; set; }

        [Required]
        public string Status { get; set; } = null!; // Нова колонка, куди кинули таску

        [Required]
        public int OrderIndex { get; set; } // Новий індекс у цій колонці
    }

    /// <summary>
    /// Обгортка для відправки масиву тасок при масовому оновленні Drag & Drop
    /// </summary>
    public class ReorderTasksDto
    {
        [Required]
        public List<UpdateTaskPositionDto> Tasks { get; set; } = new();
    }

    public class WorkspaceTeamMemberDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = null!;
    }
}