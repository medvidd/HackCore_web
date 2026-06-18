using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace HackCoreBack.DTOs
{
    // TRACKS DTOs

    public class TrackDto
    {
        public Guid Id { get; set; }

        public string Name { get; set; } = null!;

        public string? QualificationGuidelines { get; set; }
        public string? MainTaskGuidelines { get; set; }
        public DateTime? QualificationDeadline { get; set; }
    }

    public class CreateTrackDto
    {
        [Required, MaxLength(100)]
        public string Name { get; set; } = null!;
    }

    public class UpdateTrackNameDto
    {
        [Required, MaxLength(100)]
        public string Name { get; set; } = null!;
    }

    public class UpdateTrackGuidelinesDto
    {
        public string? QualificationGuidelines { get; set; }
        public string? MainTaskGuidelines { get; set; }
        public DateTime? QualificationDeadline { get; set; }
    }


    // SCHEDULE DTOs

    public class ScheduleEventDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = null!;
        public string? Description { get; set; }

        public string EventType { get; set; } = null!;

        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public int Order { get; set; }
    }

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

        public int Order { get; set; }
    }

    public class UpdateScheduleOrderDto
    {
        public Guid EventId { get; set; }
        public int NewOrder { get; set; }
    }

    public class ReorderScheduleDto
    {
        [Required]
        public List<UpdateScheduleOrderDto> Orders { get; set; } = new();
    }
}