using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using HackCoreBack.Models; 

namespace HackCoreBack.DTOs
{
    public class TeamMemberDto
    {
        public Guid MemberId { get; set; }
        public string Name { get; set; } = null!; 
        public string Email { get; set; } = null!; 
        public string? RoleInTeam { get; set; } 
        public string AvatarInitial { get; set; } = null!; 
        public List<string> Skills { get; set; } = new(); 
        public bool IsPresent { get; set; } 
        public string? PhoneNumber { get; set; } 
    }

    public class TeamSummaryDto
    {
        public Guid Id { get; set; } 
        public string Name { get; set; } = null!; 
        public string TrackName { get; set; } = null!; 
        public string Status { get; set; }
        public bool IsLookingForMembers { get; set; } 

        public int MembersCount { get; set; } 
        public int MaxMembers { get; set; } 
        public int CheckedInCount { get; set; } 

        public string? QualificationLink { get; set; } 

        public List<TeamMemberDto> Members { get; set; } = new();
    }

    public class LoneWolfDto
    {
        public Guid MemberId { get; set; } 
        public string Name { get; set; } = null!; 
        public string Email { get; set; } = null!; 
        public string? Description { get; set; } 
        public string AvatarInitial { get; set; } = null!;
        public List<string> Skills { get; set; } = new();
        public string? PhoneNumber { get; set; } 
    }

    public class UpdateTeamStatusDto
    {
        [Required]
        public string Status { get; set; } = null!;
    }

    public class UpdateCheckInStatusDto
    {
        [Required]
        public bool IsPresent { get; set; }
    }
}