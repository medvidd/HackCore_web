using HackCoreBack.DTOs;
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
    [Route("api/hackathons/{hackathonId}/dashboard")]
    [Authorize]
    public class ParticipantDashboardController : ControllerBase
    {
        private readonly DbConfig _context;
        private readonly IHubContext<HackathonHub> _hubContext;

        public ParticipantDashboardController(DbConfig context, IHubContext<HackathonHub> hubContext)
        {
            _context = context;
            _hubContext = hubContext;
        }

        // ======================================================================
        // 1. GET: Отримати стан дашборду (State Machine)
        // ======================================================================
        [HttpGet]
        public async Task<IActionResult> GetDashboard(Guid hackathonId)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
            if (!Guid.TryParse(userIdStr, out var userId)) return Unauthorized();

            // 1. Отримуємо учасника з усіма необхідними зв'язками
            var participant = await _context.Participants
                .Include(p => p.Member).ThenInclude(m => m.Hackathon)
                .Include(p => p.Team).ThenInclude(t => t!.Track).ThenInclude(tr => tr!.Category)
                .FirstOrDefaultAsync(p => p.Member.HackathonId == hackathonId && p.Member.UserId == userId);

            if (participant == null)
                return Forbid("You are not a participant of this hackathon.");

            var hackathon = participant.Member.Hackathon;
            var team = participant.Team;

            var dashboard = new ParticipantDashboardDto
            {
                HackathonName = hackathon.Name
            };

            // ------------------------------------------
            // ЛОГІКА ВИЗНАЧЕННЯ СТАДІЙ (STATE MACHINE)
            // ------------------------------------------

            // СТАДІЯ 1: Немає команди АБО команда ще шукає учасників
            if (team == null || team.IsLookingForMembers)
            {
                dashboard.CurrentStage = 1;
                return Ok(dashboard);
            }

            // СТАДІЯ 2: Команда зібрана, але кваліфікаційну лінку ще не здали
            if (string.IsNullOrEmpty(team.QualificationLink))
            {
                dashboard.CurrentStage = 2;
                dashboard.TrackName = team.Track?.Category?.Name ?? "General Track";
                dashboard.QualificationGuidelines = team.Track?.QualificationGuidelines;
                dashboard.QualificationDeadline = team.Track?.QualificationDeadline;
                dashboard.QualificationSubmitted = false;
                return Ok(dashboard);
            }

            // Якщо лінка є, значить ми як мінімум на Стадії 3
            dashboard.TrackName = team.Track?.Category?.Name;
            dashboard.QualificationSubmitted = true;
            dashboard.QualificationLink = team.QualificationLink;
            dashboard.TeamStatus = team.Status.ToString().ToLower(); // pending, approved, rejected
            dashboard.IsCheckedIn = participant.IsPresent;
            dashboard.IsTimerRunning = hackathon.CodingTimerStatus == TimerStatus.Running;
            bool hasTimerStarted = hackathon.CodingTimerStatus != TimerStatus.NotStarted;

            // СТАДІЯ 3: Чекаємо перевірку організаторів, чек-ін або старт таймера
            if (team.Status != TeamStatus.Approved || !participant.IsPresent || !hasTimerStarted)
            {
                dashboard.CurrentStage = 3;
                return Ok(dashboard);
            }

            // СТАДІЯ 4: Активний Хакатон (Все схвалено, чек-ін пройдено, час пішов)
            dashboard.CurrentStage = 4;

            dashboard.IsTimerRunning = hackathon.CodingTimerStatus == TimerStatus.Running;

            dashboard.TimerRemainingSeconds = CalculateRemainingSeconds(hackathon);

            if (dashboard.IsTimerRunning)
            {
                dashboard.TimerEndTime = DateTime.UtcNow.AddSeconds(dashboard.TimerRemainingSeconds);
            }

            // Завантажуємо таски з Канбану команди
            var tasks = await _context.KanbanTasks
                .Where(t => t.TeamId == team.Id)
                .ToListAsync();

            dashboard.TeamProgress = new DashboardTeamProgressDto
            {
                ToDo = tasks.Count(t => t.Status == KanbanTaskStatus.ToDo),
                InProgress = tasks.Count(t => t.Status == KanbanTaskStatus.InProgress),
                Done = tasks.Count(t => t.Status == KanbanTaskStatus.Done),
                Dropped = tasks.Count(t => t.Status == KanbanTaskStatus.Dropped)
            };

            // Пріоритетні завдання (беруться лише ToDo та InProgress)
            dashboard.PriorityTasks = tasks
                .Where(t => t.Status == KanbanTaskStatus.ToDo || t.Status == KanbanTaskStatus.InProgress)
                .OrderBy(t => t.Status)
                .ThenBy(t => t.OrderIndex)
                .Take(4)
                .Select(t => new DashboardTaskDto
                {
                    Id = t.Id,
                    Title = t.Title,
                    Status = t.Status.ToString() // "ToDo" або "InProgress"
                })
                .ToList();

            // Останнє оголошення
            var latestAnnouncement = await _context.Notifications
                .Where(n => n.HackathonId == hackathonId &&
                            n.Type == NotificationType.Announcement &&
                            (n.TargetTeamId == null || n.TargetTeamId == team.Id))
                .OrderByDescending(n => n.CreatedAt)
                .FirstOrDefaultAsync();

            if (latestAnnouncement != null)
            {
                dashboard.LatestAnnouncement = new DashboardAnnouncementDto
                {
                    Title = latestAnnouncement.Tag ?? "Announcement",
                    Message = latestAnnouncement.Message!
                };
            }

            // Найближча подія з розкладу
            var nextEvent = await _context.Schedules
                .Where(s => s.HackathonId == hackathonId && s.StartTime > DateTime.UtcNow)
                .OrderBy(s => s.StartTime)
                .FirstOrDefaultAsync();

            if (nextEvent != null)
            {
                dashboard.NextEvent = new DashboardNextEventDto
                {
                    Name = nextEvent.Title,
                    Time = nextEvent.StartTime,
                    Location = nextEvent.Description
                };
            }

            return Ok(dashboard);
        }

        // ======================================================================
        // 2. POST: Відправка посилання на кваліфікацію
        // ======================================================================
        [HttpPost("qualification")]
        public async Task<IActionResult> SubmitQualification(Guid hackathonId, [FromBody] SubmitQualificationDto dto)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
            if (!Guid.TryParse(userIdStr, out var userId)) return Unauthorized();

            var participant = await _context.Participants
                .Include(p => p.Team)
                .FirstOrDefaultAsync(p => p.Member.HackathonId == hackathonId && p.Member.UserId == userId);

            if (participant?.Team == null || string.IsNullOrWhiteSpace(dto.QualificationLink))
                return BadRequest(new { message = "Cannot submit qualification. Team not found or invalid link." });

            participant.Team.QualificationLink = dto.QualificationLink;
            await _context.SaveChangesAsync();

            // ДИНАМІКА: Сповіщаємо команду
            await _hubContext.Clients.Group($"team-{participant.Team.Id}").SendAsync("DashboardStateChanged");

            // ДИНАМІКА: Сповіщаємо організаторів (на майбутнє)
            await _hubContext.Clients.Group($"hackathon-{hackathonId}-organizers").SendAsync("NewQualificationSubmitted", participant.Team.Id);

            return Ok(new { message = "Qualification submitted successfully." });
        }

        // ======================================================================
        // ДОПОМІЖНІ МЕТОДИ
        // ======================================================================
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
    }
}