using System;
using System.Collections.Generic;

namespace HackCoreBack.Models;

public partial class Hackathon
{
    public Guid Id { get; set; }

    public string Name { get; set; } = null!;

    public string? Description { get; set; }

    public string? LogoUrl { get; set; }

    public string ThemeColorHex { get; set; } = null!;

    public string JoinCode { get; set; } = null!;

    public DateTime StartDate { get; set; }

    public DateTime EndDate { get; set; }

    public int AllocatedCodingMinutes { get; set; }

    public DateTime? ActiveFreezeTime { get; set; }

    public int? PausedRemainingSeconds { get; set; }

    public TimerStatus CodingTimerStatus { get; set; }

    public int MaxTeams { get; set; }

    public int MaxTeamMembers { get; set; }

    public bool AreResultsPublished { get; set; }

    public Guid CreatorId { get; set; }

    public virtual ICollection<HackathonMember> HackathonMembers { get; set; } = new List<HackathonMember>();

    public virtual ICollection<HackathonTrack> HackathonTracks { get; set; } = new List<HackathonTrack>();

    public virtual ICollection<JudgingCriterion> JudgingCriteria { get; set; } = new List<JudgingCriterion>();

    public virtual ICollection<Notification> Notifications { get; set; } = new List<Notification>();

    public virtual ICollection<Schedule> Schedules { get; set; } = new List<Schedule>();

    public virtual ICollection<Team> Teams { get; set; } = new List<Team>();
}
