using System;
using System.Collections.Generic;

namespace HackCoreBack.Models;

public partial class Participant
{
    public Guid MemberId { get; set; }

    public Guid? TeamId { get; set; }

    public string? RoleInTeam { get; set; }

    public List<string>? Skills { get; set; } = new List<string>();

    public string? Description { get; set; }

    public bool IsPresent { get; set; }

    public virtual HackathonMember Member { get; set; } = null!;

    public virtual Team? Team { get; set; }

    public virtual ICollection<TeamJoinRequest> TeamJoinRequests { get; set; } = new List<TeamJoinRequest>();
}
