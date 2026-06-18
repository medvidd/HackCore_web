using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace HackCoreBack.DTOs
{
    // CRITERIA SETUP

    public class JudgingCriterionDto
    {
        public Guid Id { get; set; }
        public Guid TrackId { get; set; }
        public string Name { get; set; } = null!;
        public double MaxPoints { get; set; }
    }

    public class CreateCriterionDto
    {
        [Required]
        public Guid TrackId { get; set; }

        [Required, MaxLength(100)]
        public string Name { get; set; } = null!;

        [Required, Range(0.5, 100)] 
        public double MaxPoints { get; set; }
    }


    // EVALUATION SHEET 

    public class ScoreDto
    {
        [Required]
        public Guid CriterionId { get; set; }

        [Required, Range(0, 100)]
        public double Points { get; set; }
    }

    public class TeamEvaluationDto
    {
        public Guid TeamId { get; set; }
        public Guid JudgeId { get; set; }
        public List<ScoreDto> Scores { get; set; } = new();
        public string? Feedback { get; set; } 
    }

    public class SaveEvaluationDto
    {
        [Required]
        public Guid TeamId { get; set; }

        [Required]
        public List<ScoreDto> Scores { get; set; } = new();

        [MaxLength(2000)] 
        public string? Feedback { get; set; }
    }

    public class JudgeInfoDto
    {
        public Guid JudgeId { get; set; } 
        public string Name { get; set; } = null!; 
        public string Role { get; set; } = null!; 
    }


    // LEADERBOARD

    public class LeaderboardTeamDto
    {
        public Guid TeamId { get; set; }
        public string TeamName { get; set; } = null!;
        public Guid TrackId { get; set; }
        public string TrackName { get; set; } = null!;
        public double RawAverage { get; set; }
        public double FinalScore { get; set; }
        public int EvaluatedByJudgesCount { get; set; }
    }
}