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

        // ─── GET: повертає поточний стан таймера ────────────────────────
        // Використовується при ініціалізації воркспейсу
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

        // ─── POST: start ─────────────────────────────────────────────────
        [HttpPost("start")]
        public async Task<IActionResult> Start(Guid hackathonId)
        {
            if (!await IsOrganizerAsync(hackathonId)) return Forbid();

            var hackathon = await _db.Hackathons.FindAsync(hackathonId);
            if (hackathon == null) return NotFound();

            // Якщо вже запущено — нічого не робимо
            if (hackathon.CodingTimerStatus == TimerStatus.Running)
                return Ok(BuildBroadcastPayload(hackathon));

            // Якщо таймер поставлено на паузу — відновлюємо з PausedRemainingSeconds
            // Якщо таймер ще не запускався — встановлюємо повне значення AllocatedCodingMinutes
            if (hackathon.CodingTimerStatus != TimerStatus.Paused)
            {
                hackathon.PausedRemainingSeconds = hackathon.AllocatedCodingMinutes * 60;
            }

            hackathon.CodingTimerStatus = TimerStatus.Running;
            hackathon.ActiveFreezeTime = DateTime.UtcNow; // Час, з якого відлічуємо

            await _db.SaveChangesAsync();

            var payload = BuildBroadcastPayload(hackathon);
            await _hub.Clients.Group($"hackathon-{hackathonId}")
                .SendAsync("TimerUpdated", payload);

            return Ok(payload);
        }

        // ─── POST: pause ─────────────────────────────────────────────────
        [HttpPost("pause")]
        public async Task<IActionResult> Pause(Guid hackathonId)
        {
            if (!await IsOrganizerAsync(hackathonId)) return Forbid();

            var hackathon = await _db.Hackathons.FindAsync(hackathonId);
            if (hackathon == null) return NotFound();

            if (hackathon.CodingTimerStatus != TimerStatus.Running)
                return Ok(BuildBroadcastPayload(hackathon));

            // Зберігаємо точну кількість секунд, що залишилися
            hackathon.PausedRemainingSeconds = CalculateRemainingSeconds(hackathon);
            hackathon.CodingTimerStatus = TimerStatus.Paused;
            hackathon.ActiveFreezeTime = null; // Зупиняємо відлік

            await _db.SaveChangesAsync();

            var payload = BuildBroadcastPayload(hackathon);
            await _hub.Clients.Group($"hackathon-{hackathonId}")
                .SendAsync("TimerUpdated", payload);

            return Ok(payload);
        }

        // ─── POST: stop ──────────────────────────────────────────────────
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

        // ─── POST: add-time ──────────────────────────────────────────────
        [HttpPost("add-time")]
        public async Task<IActionResult> AddTime(Guid hackathonId, [FromBody] AddTimeDto dto)
        {
            if (!await IsOrganizerAsync(hackathonId)) return Forbid();

            var hackathon = await _db.Hackathons.FindAsync(hackathonId);
            if (hackathon == null) return NotFound();

            var secondsToAdd = dto.Minutes * 60;

            if (hackathon.CodingTimerStatus == TimerStatus.Running)
            {
                // Поточний залишок + додатковий час
                var currentRemaining = CalculateRemainingSeconds(hackathon);
                hackathon.PausedRemainingSeconds = currentRemaining + secondsToAdd;
                // Скидаємо freeze time, щоб новий відлік йшов від зараз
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

        // ─── Helpers ─────────────────────────────────────────────────────

        /// <summary>
        /// Якщо таймер запущено — рахуємо залишок динамічно від ActiveFreezeTime.
        /// Якщо на паузі або зупинено — повертаємо збережене значення.
        /// </summary>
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

        /// <summary>
        /// Формує payload, який клієнти отримують через SignalR або HTTP.
        /// Містить статус, залишок секунд і серверний UTC-час — щоб клієнт міг
        /// скомпенсувати мережеву затримку.
        /// </summary>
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

            // Admin і Manager вважаються організаторами
            return member?.Role is MemberRole.Admin or MemberRole.Manager;
        }
    }

    // ─── DTOs ─────────────────────────────────────────────────────────────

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