using System;
using System.Collections.Generic;

namespace HackCoreBack.Models;

public partial class Schedule
{
    public Guid Id { get; set; }

    public Guid HackathonId { get; set; }

    public string Title { get; set; } = null!;

    public string? Description { get; set; }

    public EventType EventType { get; set; }

    public DateTime StartTime { get; set; }

    public DateTime EndTime { get; set; }

    public int Order { get; set; }

    public virtual Hackathon Hackathon { get; set; } = null!;
}
