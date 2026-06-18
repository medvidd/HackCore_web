using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace HackCoreBack.DTOs
{
    public class WorkspaceBoardDto
    {
        public string? MainTaskGuidelines { get; set; }

        public Guid TeamId { get; set; }

        public ProjectResourcesDto Resources { get; set; } = new();

        public List<WorkspaceTaskDto> Tasks { get; set; } = new();

        public List<WorkspaceTeamMemberDto> TeamMembers { get; set; } = new();

    }

    public class ProjectResourcesDto
    {
        [MaxLength(500)]
        [Url(ErrorMessage = "Invalid URL format for GitHub")]
        public string? Github { get; set; }

        [MaxLength(500)]
        [Url(ErrorMessage = "Invalid URL format for Figma")]
        public string? Figma { get; set; }
    }

    public class WorkspaceTaskDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = null!;
        public string? Description { get; set; }

        public string Status { get; set; } = null!;
        public int OrderIndex { get; set; }

        public Guid? AssigneeId { get; set; }
        public string? AssigneeName { get; set; } 
    }
    
    public class SaveWorkspaceTaskDto
    {
        [Required]
        [MaxLength(200)]
        public string Title { get; set; } = null!;

        [MaxLength(2000)]
        public string? Description { get; set; }

        public Guid? AssigneeId { get; set; }

        [Required]
        public string Status { get; set; } = null!; 
    }

    public class UpdateTaskPositionDto
    {
        [Required]
        public Guid TaskId { get; set; }

        [Required]
        public string Status { get; set; } = null!; 

        [Required]
        public int OrderIndex { get; set; } 
    }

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