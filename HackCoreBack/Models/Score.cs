using System;
using System.Collections.Generic;

namespace HackCoreBack.Models;

public partial class Score
{
    public Guid Id { get; set; }

    public Guid TeamId { get; set; }

    public Guid JudgeId { get; set; }

    public Guid CriterionId { get; set; }

    public double Points { get; set; }

    public virtual JudgingCriterion Criterion { get; set; } = null!;

    public virtual HackathonMember Judge { get; set; } = null!;

    public virtual Team Team { get; set; } = null!;
}
