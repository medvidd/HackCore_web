using System;
using System.Collections.Generic;

namespace HackCoreBack.Models;

public partial class KanbanTask
{
    public Guid Id { get; set; }

    public Guid TeamId { get; set; }

    public Guid? AssigneeId { get; set; }

    public string Title { get; set; } = null!;

    public string? Description { get; set; }

    public KanbanTaskStatus Status { get; set; }

    public int OrderIndex { get; set; }

    public virtual HackathonMember? Assignee { get; set; }

    public virtual Team Team { get; set; } = null!;
}
