using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace HackCoreBack.DTOs
{
    // FIND A TEAM

    public class TeamHubCardDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = null!;
        public string TrackName { get; set; } = null!; 
        public int MemberCount { get; set; }
        public int MaxMembers { get; set; }
        public string? Description { get; set; }
        public List<string> LookingForSkills { get; set; } = new();
    }

    public class CreateJoinRequestDto
    {
        [Required]
        public Guid TeamId { get; set; }

        [MaxLength(1000)]
        public string? Message { get; set; }
    }


    // MY REQUESTS 

    public class SentRequestDto
    {
        public Guid Id { get; set; } 
        public Guid TeamId { get; set; }
        public string TeamName { get; set; } = null!;
        public string Status { get; set; } = null!; 
        public string? Message { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class TeamInvitationDto
    {
        public Guid Id { get; set; } 
        public Guid TeamId { get; set; }
        public string TeamName { get; set; } = null!;
        public string TeamCaptain { get; set; } = null!; 
        public string? Message { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class MyMatchmakingRequestsDto
    {
        public List<TeamInvitationDto> Invitations { get; set; } = new();
        public List<SentRequestDto> Sent { get; set; } = new();
    }


    // FELLOW HACKERS / FIND MEMBERS

    public class HackerProfileCardDto
    {
        public Guid MemberId { get; set; }
        public string FirstName { get; set; } = null!;
        public string LastName { get; set; } = null!;
        public string Email { get; set; } = null!;
        public string? PhoneNumber { get; set; }
        public DateOnly? Birthday { get; set; }
        public List<string> Skills { get; set; } = new();
        public string Description { get; set; } = "";
    }


    // JOIN REQUESTS 

    public class IncomingJoinRequestDto
    {
        public Guid Id { get; set; } 
        public Guid MemberId { get; set; } 
        public string UserName { get; set; } = null!; 
        public string UserEmail { get; set; } = null!;
        public string? UserPhoneNumber { get; set; }
        public DateOnly? UserBirthday { get; set; }
        public List<string> UserSkills { get; set; } = new();
        public string UserDescription { get; set; } = "";

        public string? Message { get; set; } 
        public DateTime CreatedAt { get; set; }
    }


    // TEAM SETTINGS 

    public class CreateHubTeamDto
    {
        [Required, MaxLength(150)]
        public string Name { get; set; } = null!;

        [Required]
        public Guid TrackId { get; set; }

        public string Description { get; set; } = "";

        public List<string> LookingForSkills { get; set; } = new();
    }

    public class UpdateHubTeamDto
    {
        [Required, MaxLength(150)]
        public string Name { get; set; } = null!;

        [Required]
        public Guid TrackId { get; set; }

        public string Description { get; set; } = "";

        public List<string> LookingForSkills { get; set; } = new();
    }
}