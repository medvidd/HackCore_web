using System;
using System.Collections.Generic;

namespace HackCoreBack.Models;

public partial class HackathonTrack
{
    public Guid Id { get; set; }

    public Guid HackathonId { get; set; }

    public Guid CategoryId { get; set; }

    public string? QualificationGuidelines { get; set; }

    public string? MainTaskGuidelines { get; set; }

    public DateTime? QualificationDeadline { get; set; }

    public virtual Category Category { get; set; } = null!;

    public virtual Hackathon Hackathon { get; set; } = null!;

    public virtual ICollection<Team> Teams { get; set; } = new List<Team>();
}
