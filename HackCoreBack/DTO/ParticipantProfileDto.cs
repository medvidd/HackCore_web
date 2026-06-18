using System;
using System.Collections.Generic;

namespace HackCoreBack.DTOs;

public class ParticipantProfileDto
{
    public string FirstName { get; set; } = null!;
    public string LastName { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string? PhoneNumber { get; set; }
    public DateOnly? Birthday { get; set; }

    public string Description { get; set; } = "";
    public List<string> Skills { get; set; } = new List<string>();
}

public class UpdateParticipantProfileDto
{
    public string Description { get; set; } = "";
    public List<string> Skills { get; set; } = new List<string>();
}