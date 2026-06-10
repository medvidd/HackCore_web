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
    [Route("api/hackathons/{hackathonId}/help-desk")]
    [Authorize]
    public class HelpDeskController : ControllerBase
    {
        private readonly DbConfig _context;
        private readonly IHubContext<HackathonHub> _hubContext;

        public HelpDeskController(DbConfig context, IHubContext<HackathonHub> hubContext)
        {
            _context = context;
            _hubContext = hubContext;
        }

        // --- ДОПОМІЖНИЙ МЕТОД ---
        private async Task<bool> IsOrganizerAsync(Guid hackathonId)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
            if (!Guid.TryParse(userIdStr, out var userId)) return false;

            var member = await _context.HackathonMembers
                .FirstOrDefaultAsync(m => m.HackathonId == hackathonId && m.UserId == userId);

            return member?.Role is MemberRole.Admin or MemberRole.Manager;
        }

        // ======================================================================
        // 1. АНОНСИ (ANNOUNCEMENTS)
        // ======================================================================

        [HttpGet("announcements")]
        public async Task<IActionResult> GetAnnouncements(Guid hackathonId)
        {
            if (!await IsOrganizerAsync(hackathonId))
                return Forbid("Only organizers can view the full announcements history.");

            var announcements = await _context.Notifications
                .Include(n => n.Sender).ThenInclude(m => m.User)
                .Include(n => n.TargetTeam)
                .Where(n => n.HackathonId == hackathonId && n.Type == NotificationType.Announcement)
                .OrderByDescending(n => n.CreatedAt)
                .Select(n => new AnnouncementDto
                {
                    Id = n.Id,
                    Tag = n.Tag,
                    Message = n.Message!,
                    CreatedAt = n.CreatedAt,
                    SenderName = $"{n.Sender.User.FirstName} {n.Sender.User.LastName}",
                    TargetTeamId = n.TargetTeamId,
                    TargetTeamName = n.TargetTeam != null ? n.TargetTeam.Name : null
                })
                .ToListAsync();

            return Ok(announcements);
        }

        [HttpPost("announcements")]
        public async Task<IActionResult> SendAnnouncement(Guid hackathonId, [FromBody] SendAnnouncementDto dto)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
            var userId = Guid.Parse(userIdStr!);

            var sender = await _context.HackathonMembers
                .Include(m => m.User)
                .FirstOrDefaultAsync(m => m.HackathonId == hackathonId && m.UserId == userId);

            if (sender == null || sender.Role == MemberRole.Participant)
                return Forbid("Only organizers can send announcements.");

            var announcement = new Notification
            {
                Id = Guid.NewGuid(),
                HackathonId = hackathonId,
                SenderId = sender.Id,
                TargetTeamId = dto.TargetTeamId,
                Tag = dto.Tag,
                Message = dto.Message,
                Type = NotificationType.Announcement,
                IsResolved = true, // Анонси не потребують "вирішення"
                CreatedAt = DateTime.UtcNow
            };

            _context.Notifications.Add(announcement);
            await _context.SaveChangesAsync();

            // Формуємо DTO для відправки через SignalR
            var payload = new AnnouncementDto
            {
                Id = announcement.Id,
                Tag = announcement.Tag,
                Message = announcement.Message,
                CreatedAt = announcement.CreatedAt,
                SenderName = $"{sender.User.FirstName} {sender.User.LastName}",
                TargetTeamId = announcement.TargetTeamId,
                TargetTeamName = announcement.TargetTeamId.HasValue
                    ? (await _context.Teams.FindAsync(announcement.TargetTeamId))?.Name
                    : null
            };

            // Відправляємо всім або конкретній команді
            if (dto.TargetTeamId.HasValue)
            {
                var targetTeamId = dto.TargetTeamId.Value;

                // 1. Відправляємо групі команди (страхуємося від case-sensitivity)
                await _hubContext.Clients.Group($"team-{targetTeamId}").SendAsync("NewAnnouncement", payload);
                await _hubContext.Clients.Group($"team-{targetTeamId.ToString().ToLower()}").SendAsync("NewAnnouncement", payload);

                // 2. БЕЗВІДМОВНИЙ ФОЛБЕК: Відправляємо кожному учаснику команди напряму через user-group
                // Фолбек через user-groups (шукаємо через Participants)
                var teamMembers = await _context.Participants
                    .Where(p => p.TeamId == targetTeamId)
                    .Select(p => p.Member.UserId)
                    .ToListAsync();

                foreach (var memberId in teamMembers)
                {
                    await _hubContext.Clients.Group($"user-{memberId}").SendAsync("NewAnnouncement", payload);
                    await _hubContext.Clients.Group($"user-{memberId.ToString().ToLower()}").SendAsync("NewAnnouncement", payload);
                }

                // 3. Відправляємо організаторам
                await _hubContext.Clients.Group($"hackathon-{hackathonId}-organizers").SendAsync("NewAnnouncement", payload);
            }
            else
            {
                // Для масових - відправляємо всім
                await _hubContext.Clients.Group($"hackathon-{hackathonId}").SendAsync("NewAnnouncement", payload);
            }

            return Ok(payload);
        }

        // ======================================================================
        // 2. ЗАПИТИ ПРО ДОПОМОГУ (HELP REQUESTS)
        // ======================================================================

        [HttpGet("requests")]
        public async Task<IActionResult> GetHelpRequests(Guid hackathonId)
        {
            if (!await IsOrganizerAsync(hackathonId))
                return Forbid("Only organizers can view help requests.");

            var requests = await _context.Notifications
                .Include(n => n.TargetTeam)
                .Where(n => n.HackathonId == hackathonId && n.Type == NotificationType.HelpRequest)
                .OrderByDescending(n => n.CreatedAt)
                .Select(n => new HelpRequestDto
                {
                    Id = n.Id,
                    TeamId = n.TargetTeamId.Value,
                    TeamName = n.TargetTeam!.Name,
                    Message = n.Message!,
                    IsResolved = n.IsResolved,
                    CreatedAt = n.CreatedAt
                })
                .ToListAsync();

            return Ok(requests);
        }

        [HttpPatch("requests/{id}/resolve")]
        public async Task<IActionResult> ResolveHelpRequest(Guid hackathonId, Guid id)
        {
            if (!await IsOrganizerAsync(hackathonId))
                return Forbid("Only organizers can resolve help requests.");

            var request = await _context.Notifications
                .FirstOrDefaultAsync(n => n.Id == id && n.HackathonId == hackathonId && n.Type == NotificationType.HelpRequest);

            if (request == null) return NotFound("Help request not found.");

            request.IsResolved = true;
            await _context.SaveChangesAsync();

            // Відправляємо сигнал, щоб картка миттєво зникла з вкладки Active
            await _hubContext.Clients.Group($"hackathon-{hackathonId}-organizers").SendAsync("HelpRequestResolved", id);

            // Також сповіщаємо саму команду, що їхній запит позначено як вирішений
            if (request.TargetTeamId.HasValue)
            {
                var targetTeamId = request.TargetTeamId.Value;

                await _hubContext.Clients.Group($"team-{targetTeamId}").SendAsync("YourRequestResolved", id);
                await _hubContext.Clients.Group($"team-{targetTeamId.ToString().ToLower()}").SendAsync("YourRequestResolved", id);

                // Фолбек через user-groups
                // Фолбек через user-groups (шукаємо через Participants)
                var teamMembers = await _context.Participants
                    .Where(p => p.TeamId == targetTeamId)
                    .Select(p => p.Member.UserId)
                    .ToListAsync();

                foreach (var memberId in teamMembers)
                {
                    await _hubContext.Clients.Group($"user-{memberId}").SendAsync("YourRequestResolved", id);
                    await _hubContext.Clients.Group($"user-{memberId.ToString().ToLower()}").SendAsync("YourRequestResolved", id);
                }
            }

            return Ok(new { message = "Request marked as resolved." });
        }
    }
}