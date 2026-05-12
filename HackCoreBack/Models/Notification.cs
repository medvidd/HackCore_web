using System;
using System.Collections.Generic;

namespace HackCoreBack.Models;

public partial class Notification
{
    public Guid Id { get; set; }

    public Guid HackathonId { get; set; }

    public Guid SenderId { get; set; }

    public Guid? TargetTeamId { get; set; }

    public string? Tag { get; set; }

    public string? Message { get; set; }

    public NotificationType Type { get; set; }

    public bool IsResolved { get; set; }

    public DateTime CreatedAt { get; set; }

    public virtual Hackathon Hackathon { get; set; } = null!;

    public virtual HackathonMember Sender { get; set; } = null!;

    public virtual Team? TargetTeam { get; set; }
}
