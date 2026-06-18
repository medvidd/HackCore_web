using HackCoreBack.Hubs;
using HackCoreBack.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace HackCoreBack.Controllers
{
    [ApiController]
    [Route("api/Hackathons/{hackathonId}/timer")]
    [Authorize]
    public class TimerController : ControllerBase
    {
        private readonly DbConfig _db;
        private readonly IHubContext<HackathonHub> _hub;

        public TimerController(DbConfig db, IHubContext<HackathonHub> hub)
        {
            _db = db;
            _hub = hub;
        }

        [HttpGet]
        public async Task<IActionResult> GetTimerState(Guid hackathonId)
        {
            var hackathon = await _db.Hackathons.FindAsync(hackathonId);
            if (hackathon == null) return NotFound();

            var remainingSeconds = CalculateRemainingSeconds(hackathon);

            return Ok(new TimerStateDto
            {
                Status = hackathon.CodingTimerStatus.ToString(),
                RemainingSeconds = remainingSeconds,
                ServerUtcNow = DateTime.UtcNow
            });
        }

        [HttpPost("start")]
        public async Task<IActionResult> Start(Guid hackathonId)
        {
            if (!await IsOrganizerAsync(hackathonId)) return Forbid();

            var hackathon = await _db.Hackathons.FindAsync(hackathonId);
            if (hackathon == null) return NotFound();

            if (hackathon.CodingTimerStatus == TimerStatus.Running)
                return Ok(BuildBroadcastPayload(hackathon));

            if (hackathon.CodingTimerStatus != TimerStatus.Paused)
            {
                hackathon.PausedRemainingSeconds = hackathon.AllocatedCodingMinutes * 60;
            }

            hackathon.CodingTimerStatus = TimerStatus.Running;
            hackathon.ActiveFreezeTime = DateTime.UtcNow; 

            await _db.SaveChangesAsync();

            var payload = BuildBroadcastPayload(hackathon);
            await _hub.Clients.Group($"hackathon-{hackathonId}")
                .SendAsync("TimerUpdated", payload);

            return Ok(payload);
        }

        [HttpPost("pause")]
        public async Task<IActionResult> Pause(Guid hackathonId)
        {
            if (!await IsOrganizerAsync(hackathonId)) return Forbid();

            var hackathon = await _db.Hackathons.FindAsync(hackathonId);
            if (hackathon == null) return NotFound();

            if (hackathon.CodingTimerStatus != TimerStatus.Running)
                return Ok(BuildBroadcastPayload(hackathon));

            hackathon.PausedRemainingSeconds = CalculateRemainingSeconds(hackathon);
            hackathon.CodingTimerStatus = TimerStatus.Paused;
            hackathon.ActiveFreezeTime = null; 

            await _db.SaveChangesAsync();

            var payload = BuildBroadcastPayload(hackathon);
            await _hub.Clients.Group($"hackathon-{hackathonId}")
                .SendAsync("TimerUpdated", payload);

            return Ok(payload);
        }

        [HttpPost("stop")]
        public async Task<IActionResult> Stop(Guid hackathonId)
        {
            if (!await IsOrganizerAsync(hackathonId)) return Forbid();

            var hackathon = await _db.Hackathons.FindAsync(hackathonId);
            if (hackathon == null) return NotFound();

            hackathon.CodingTimerStatus = TimerStatus.Finished;
            hackathon.PausedRemainingSeconds = 0;
            hackathon.ActiveFreezeTime = null;

            await _db.SaveChangesAsync();

            var payload = BuildBroadcastPayload(hackathon);
            await _hub.Clients.Group($"hackathon-{hackathonId}")
                .SendAsync("TimerUpdated", payload);

            return Ok(payload);
        }

        [HttpPost("add-time")]
        public async Task<IActionResult> AddTime(Guid hackathonId, [FromBody] AddTimeDto dto)
        {
            if (!await IsOrganizerAsync(hackathonId)) return Forbid();

            var hackathon = await _db.Hackathons.FindAsync(hackathonId);
            if (hackathon == null) return NotFound();

            var secondsToAdd = dto.Minutes * 60;

            if (hackathon.CodingTimerStatus == TimerStatus.Running)
            {
                var currentRemaining = CalculateRemainingSeconds(hackathon);
                hackathon.PausedRemainingSeconds = currentRemaining + secondsToAdd;
                hackathon.ActiveFreezeTime = DateTime.UtcNow;
            }
            else if (hackathon.CodingTimerStatus == TimerStatus.Paused)
            {
                hackathon.PausedRemainingSeconds = (hackathon.PausedRemainingSeconds ?? 0) + secondsToAdd;
            }
            else
            {
                return BadRequest("Cannot add time when timer is not running or paused.");
            }

            await _db.SaveChangesAsync();

            var payload = BuildBroadcastPayload(hackathon);
            await _hub.Clients.Group($"hackathon-{hackathonId}")
                .SendAsync("TimerUpdated", payload);

            return Ok(payload);
        }

        private static int CalculateRemainingSeconds(Hackathon hackathon)
        {
            if (hackathon.CodingTimerStatus == TimerStatus.Running && hackathon.ActiveFreezeTime.HasValue)
            {
                var elapsed = (int)(DateTime.UtcNow - hackathon.ActiveFreezeTime.Value).TotalSeconds;
                var remaining = (hackathon.PausedRemainingSeconds ?? hackathon.AllocatedCodingMinutes * 60) - elapsed;
                return Math.Max(0, remaining);
            }

            return hackathon.PausedRemainingSeconds ?? hackathon.AllocatedCodingMinutes * 60;
        }

        private static TimerStateDto BuildBroadcastPayload(Hackathon hackathon)
        {
            return new TimerStateDto
            {
                Status = hackathon.CodingTimerStatus.ToString(),
                RemainingSeconds = CalculateRemainingSeconds(hackathon),
                ServerUtcNow = DateTime.UtcNow
            };
        }

        private async Task<bool> IsOrganizerAsync(Guid hackathonId)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier)
                            ?? User.FindFirstValue("sub");
            if (!Guid.TryParse(userIdStr, out var userId)) return false;

            var member = await _db.HackathonMembers
                .FirstOrDefaultAsync(m => m.HackathonId == hackathonId && m.UserId == userId);

            return member?.Role is MemberRole.Admin or MemberRole.Manager;
        }
    }

    public class TimerStateDto
    {
        public string Status { get; set; } = "NotStarted";
        public int RemainingSeconds { get; set; }
        public DateTime ServerUtcNow { get; set; }
    }

    public class AddTimeDto
    {
        public int Minutes { get; set; }
    }
}