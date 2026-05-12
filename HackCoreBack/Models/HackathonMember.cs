using System;
using System.Collections.Generic;

namespace HackCoreBack.Models;

public partial class HackathonMember
{
    public Guid Id { get; set; }

    public Guid UserId { get; set; }

    public Guid HackathonId { get; set; }

    public virtual Hackathon Hackathon { get; set; } = null!;

    public MemberRole Role { get; set; }

    public virtual ICollection<KanbanTask> KanbanTasks { get; set; } = new List<KanbanTask>();

    public virtual ICollection<Notification> Notifications { get; set; } = new List<Notification>();

    public virtual Participant? Participant { get; set; }

    public virtual ICollection<Score> Scores { get; set; } = new List<Score>();

    public virtual User User { get; set; } = null!;
}
