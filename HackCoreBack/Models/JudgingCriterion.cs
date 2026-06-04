using System;
using System.Collections.Generic;

namespace HackCoreBack.Models;

public partial class JudgingCriterion
{
    public Guid Id { get; set; }

    public Guid HackathonId { get; set; }

    public Guid TrackId { get; set; }

    public string Name { get; set; } = null!;

    public double MaxPoints { get; set; }

    public virtual Hackathon Hackathon { get; set; } = null!;

    public virtual HackathonTrack Track { get; set; } = null!; 

    public virtual ICollection<Score> Scores { get; set; } = new List<Score>();
}
