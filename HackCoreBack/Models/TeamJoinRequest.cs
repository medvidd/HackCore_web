using System;

namespace HackCoreBack.Models;

public partial class TeamJoinRequest
{
    public Guid Id { get; set; }

    public Guid TeamId { get; set; }

    public Guid MemberId { get; set; }

    public string? Message { get; set; }

    public RequestStatus Status { get; set; }

    public RequestSender SenderType { get; set; }

    public DateTime CreatedAt { get; set; }

    public virtual Team Team { get; set; } = null!;

    public virtual Participant Member { get; set; } = null!;
}