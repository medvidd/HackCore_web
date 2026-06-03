using HackCoreBack.DTOs; // Твій файл TeamManagementDtos.cs
using HackCoreBack.Hubs;
using HackCoreBack.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using System.Text.Json;

namespace HackCoreBack.Controllers
{
    [ApiController]
    [Route("api/hackathons/{hackathonId}/team-management")]
    [Authorize]
    public class TeamManagementController : ControllerBase
    {
        private readonly DbConfig _context;
        private readonly IHubContext<HackathonHub> _hubContext;

        public TeamManagementController(DbConfig context, IHubContext<HackathonHub> hubContext)
        {
            _context = context;
            _hubContext = hubContext;
        }

        // --- ДОПОМІЖНИЙ МЕТОД: Перевірка чи є юзер організатором ---
        private async Task<bool> IsOrganizerAsync(Guid hackathonId)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
            if (!Guid.TryParse(userIdStr, out var userId)) return false;

            var member = await _context.HackathonMembers
                .FirstOrDefaultAsync(m => m.HackathonId == hackathonId && m.UserId == userId);

            return member?.Role is MemberRole.Admin or MemberRole.Manager;
        }


        // ======================================================================
        // 1. GET: Отримати всі дані для вкладки (Teams + Lone Wolves)
        // ======================================================================
        [HttpGet]
        public async Task<IActionResult> GetPeopleAndTeams(Guid hackathonId)
        {
            if (!await IsOrganizerAsync(hackathonId))
                return Forbid("Only organizers can access team management.");

            var hackathon = await _context.Hackathons.FindAsync(hackathonId);
            if (hackathon == null) return NotFound("Hackathon not found.");

            // --- 1. Отримуємо Одинаків (Lone Wolves) ---
            var loneWolves = await _context.Participants
                .Include(p => p.Member).ThenInclude(m => m.User)
                .Where(p => p.TeamId == null &&
                            p.Member.HackathonId == hackathonId &&
                            p.Member.Role == MemberRole.Participant)
                .ToListAsync();

            var loneWolvesDto = loneWolves.Select(p => new LoneWolfDto
            {
                MemberId = p.MemberId,
                Name = $"{p.Member.User.FirstName} {p.Member.User.LastName}",
                Email = p.Member.User.Email,
                Description = p.Description,
                AvatarInitial = p.Member.User.FirstName.Substring(0, 1).ToUpper(),
                Skills = string.IsNullOrEmpty(p.Skills) ? new List<string>() : JsonSerializer.Deserialize<List<string>>(p.Skills)!
            }).ToList();

            // --- 2. Отримуємо Команди (Teams) ---
            var teams = await _context.Teams
                .Include(t => t.Track).ThenInclude(tr => tr.Category)
                .Include(t => t.Participants).ThenInclude(p => p.Member).ThenInclude(m => m.User)
                .Where(t => t.HackathonId == hackathonId)
                .ToListAsync();

            var teamsDto = teams.Select(t => new TeamSummaryDto
            {
                Id = t.Id,
                Name = t.Name,
                TrackName = t.Track?.Category?.Name ?? "No Track",

                // ВИПРАВЛЕНО: Перетворюємо Enum в текст ("pending", "approved", "rejected")
                Status = t.Status.ToString().ToLower(),

                IsLookingForMembers = t.IsLookingForMembers,
                MembersCount = t.Participants.Count,
                MaxMembers = hackathon.MaxTeamMembers,
                CheckedInCount = t.Participants.Count(p => p.IsPresent),
                QualificationLink = t.QualificationLink,
                Members = t.Participants.Select(p => new TeamMemberDto
                {
                    MemberId = p.MemberId,
                    Name = $"{p.Member.User.FirstName} {p.Member.User.LastName}",
                    Email = p.Member.User.Email,
                    RoleInTeam = p.RoleInTeam,
                    AvatarInitial = p.Member.User.FirstName.Substring(0, 1).ToUpper(),
                    IsPresent = p.IsPresent,
                    Skills = string.IsNullOrEmpty(p.Skills) ? new List<string>() : JsonSerializer.Deserialize<List<string>>(p.Skills)!
                }).ToList()
            }).ToList();

            // Повертаємо об'єкт з двома масивами
            return Ok(new { teams = teamsDto, loneWolves = loneWolvesDto });
        }


        // ======================================================================
        // 2. PATCH: Змінити статус команди (Approve / Reject)
        // ======================================================================
        [HttpPatch("teams/{teamId}/status")]
        public async Task<IActionResult> UpdateTeamStatus(Guid hackathonId, Guid teamId, [FromBody] UpdateTeamStatusDto dto)
        {
            if (!await IsOrganizerAsync(hackathonId))
                return Forbid("Only organizers can update team status.");

            var team = await _context.Teams.FirstOrDefaultAsync(t => t.Id == teamId && t.HackathonId == hackathonId);
            if (team == null) return NotFound("Team not found.");

            // ПЕРЕТВОРЮЄМО string -> Enum (ігноруючи регістр букв)
            if (!Enum.TryParse<TeamStatus>(dto.Status, true, out var newStatus))
            {
                return BadRequest(new { message = "Invalid status value." });
            }

            team.Status = newStatus;
            await _context.SaveChangesAsync();

            // Відправляємо саме dto.Status, щоб Angular отримав правильний рядок
            await _hubContext.Clients.Group($"hackathon-{hackathonId}")
                .SendAsync("TeamStatusUpdated", teamId, dto.Status);

            return Ok(new { message = "Team status updated successfully." });
        }


        // ======================================================================
        // 3. PATCH: Змінити статус чек-іну учасника (Present / Absent)
        // ======================================================================
        [HttpPatch("members/{memberId}/checkin")]
        public async Task<IActionResult> ToggleCheckIn(Guid hackathonId, Guid memberId, [FromBody] UpdateCheckInStatusDto dto)
        {
            if (!await IsOrganizerAsync(hackathonId))
                return Forbid("Only organizers can perform check-in.");

            var participant = await _context.Participants
                .Include(p => p.Member)
                .FirstOrDefaultAsync(p => p.MemberId == memberId && p.Member.HackathonId == hackathonId);

            if (participant == null) return NotFound("Participant not found.");

            participant.IsPresent = dto.IsPresent;
            await _context.SaveChangesAsync();

            // Відправляємо оновлення через SignalR
            await _hubContext.Clients.Group($"hackathon-{hackathonId}")
                .SendAsync("ParticipantCheckInUpdated", memberId, dto.IsPresent);

            return Ok(new { message = "Check-in status updated successfully." });
        }
    }
}