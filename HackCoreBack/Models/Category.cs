using System;
using System.Collections.Generic;

namespace HackCoreBack.Models;

public partial class Category
{
    public Guid Id { get; set; }

    public string Name { get; set; } = null!;

    public virtual ICollection<HackathonTrack> HackathonTracks { get; set; } = new List<HackathonTrack>();
}
