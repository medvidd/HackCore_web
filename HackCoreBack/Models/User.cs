using System;
using System.Collections.Generic;

namespace HackCoreBack.Models;

public partial class User
{
    public Guid Id { get; set; }

    public string FirstName { get; set; } = null!;

    public string LastName { get; set; } = null!;

    public string Email { get; set; } = null!;

    public string PasswordHash { get; set; } = null!;

    public string? PhoneNumber { get; set; }

    public DateOnly? Birthday { get; set; }

    public virtual ICollection<HackathonMember> HackathonMembers { get; set; } = new List<HackathonMember>();
}
