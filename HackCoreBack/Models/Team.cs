using System;
using System.Collections.Generic;

namespace HackCoreBack.Models;

public partial class Team
{
    public Guid Id { get; set; }

    public Guid HackathonId { get; set; }

    public Guid? TrackId { get; set; }

    public string Name { get; set; } = null!;

    public string? QualificationLink { get; set; }

    public TeamStatus Status { get; set; }

    public bool IsLookingForMembers { get; set; }

    public virtual Hackathon Hackathon { get; set; } = null!;

    public virtual ICollection<KanbanTask> KanbanTasks { get; set; } = new List<KanbanTask>();

    public virtual ICollection<Notification> Notifications { get; set; } = new List<Notification>();

    public virtual ICollection<Participant> Participants { get; set; } = new List<Participant>();

    public virtual ICollection<Score> Scores { get; set; } = new List<Score>();

    public virtual HackathonTrack? Track { get; set; }
}
