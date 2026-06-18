using System;

namespace HackCoreBack.Models;

public partial class JudgeFeedback
{
    public Guid Id { get; set; }

    public Guid TeamId { get; set; }

    public Guid JudgeId { get; set; }

    public string Comment { get; set; } = null!;

    public virtual Team Team { get; set; } = null!;

    public virtual HackathonMember Judge { get; set; } = null!;
}