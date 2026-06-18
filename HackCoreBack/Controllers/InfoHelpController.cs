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
    [Route("api/hackathons/{hackathonId}/info-help")]
    [Authorize]
    public class InfoHelpController : ControllerBase
    {
        private readonly DbConfig _context;
        private readonly IHubContext<HackathonHub> _hubContext;

        public InfoHelpController(DbConfig context, IHubContext<HackathonHub> hubContext)
        {
            _context = context;
            _hubContext = hubContext;
        }

        [HttpGet("feed")]
        public async Task<IActionResult> GetFeed(Guid hackathonId)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
            if (!Guid.TryParse(userIdStr, out var userId)) return Unauthorized();

            var member = await _context.HackathonMembers
                .Include(m => m.Participant)
                .FirstOrDefaultAsync(m => m.HackathonId == hackathonId && m.UserId == userId);

            if (member == null) return Forbid("You are not a member of this hackathon.");

            var teamId = member.Participant?.TeamId;

            var notifications = await _context.Notifications
                .Where(n => n.HackathonId == hackathonId &&
                           ((n.Type == NotificationType.Announcement && (n.TargetTeamId == null || n.TargetTeamId == teamId)) ||
                            (n.Type == NotificationType.HelpRequest && n.SenderId == member.Id)))
                .OrderByDescending(n => n.CreatedAt)
                .Select(n => new ParticipantNotificationDto
                {
                    Id = n.Id,
                    Message = n.Message ?? "",
                    Timestamp = n.CreatedAt,
                    Type = n.Type.ToString(),
                    IsResolved = n.IsResolved,
                    IsImportant = n.TargetTeamId != null && n.Type == NotificationType.Announcement,
                    Tag = n.Tag 
                })
                .ToListAsync();

            return Ok(notifications);
        }

        [HttpPost("help-requests")]
        public async Task<IActionResult> CreateHelpRequest(Guid hackathonId, [FromBody] CreateHelpRequestDto dto)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
            if (!Guid.TryParse(userIdStr, out var userId)) return Unauthorized();

            var member = await _context.HackathonMembers
                .Include(m => m.Participant)
                .FirstOrDefaultAsync(m => m.HackathonId == hackathonId && m.UserId == userId);

            if (member == null) return Forbid();

            var teamId = member.Participant?.TeamId;

            string teamName = "Lone Wolf";
            if (teamId.HasValue)
            {
                var team = await _context.Teams.FindAsync(teamId.Value);
                teamName = team?.Name ?? "Unknown Team";
            }

            var request = new Notification
            {
                Id = Guid.NewGuid(),
                HackathonId = hackathonId,
                Message = dto.Message,
                Type = NotificationType.HelpRequest,
                SenderId = member.Id,
                TargetTeamId = teamId,
                CreatedAt = DateTime.UtcNow,
                IsResolved = false
            };

            _context.Notifications.Add(request);
            await _context.SaveChangesAsync();

            var organizerPayload = new HelpRequestDto
            {
                Id = request.Id,
                TeamId = teamId ?? Guid.Empty,
                TeamName = teamName,
                Message = request.Message,
                IsResolved = false,
                CreatedAt = request.CreatedAt
            };

            await _hubContext.Clients.Group($"hackathon-{hackathonId}-organizers")
                .SendAsync("NewHelpRequest", organizerPayload);


            var responsePayload = new ParticipantNotificationDto
            {
                Id = request.Id,
                Message = request.Message,
                Timestamp = request.CreatedAt,
                Type = NotificationType.HelpRequest.ToString(),
                IsResolved = false,
                IsImportant = false,
                Tag = null
            };

            if (teamId.HasValue)
            {
                await _hubContext.Clients.Group($"team-{teamId.Value}")
                    .SendAsync("TeamHelpRequestCreated", responsePayload);
            }

            return Ok(responsePayload);
        }
    }
}