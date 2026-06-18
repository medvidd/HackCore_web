using HackCoreBack.DTOs; 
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

        private async Task<bool> IsOrganizerAsync(Guid hackathonId)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
            if (!Guid.TryParse(userIdStr, out var userId)) return false;

            var member = await _context.HackathonMembers
                .FirstOrDefaultAsync(m => m.HackathonId == hackathonId && m.UserId == userId);

            return member?.Role is MemberRole.Admin or MemberRole.Manager;
        }


        [HttpGet]
        public async Task<IActionResult> GetPeopleAndTeams(Guid hackathonId)
        {
            if (!await IsOrganizerAsync(hackathonId))
                return Forbid("Only organizers can access team management.");

            var hackathon = await _context.Hackathons.FindAsync(hackathonId);
            if (hackathon == null) return NotFound("Hackathon not found.");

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
                Skills = p.Skills ?? new List<string>(),
                PhoneNumber = p.Member.User.PhoneNumber

            }).ToList();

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
                    Skills = p.Skills ?? new List<string>(),
                    PhoneNumber = p.Member.User.PhoneNumber
                }).ToList()
            }).ToList();

            return Ok(new { teams = teamsDto, loneWolves = loneWolvesDto });
        }


        [HttpPatch("teams/{teamId}/status")]
        public async Task<IActionResult> UpdateTeamStatus(Guid hackathonId, Guid teamId, [FromBody] UpdateTeamStatusDto dto)
        {
            if (!await IsOrganizerAsync(hackathonId))
                return Forbid("Only organizers can update team status.");

            var team = await _context.Teams.FirstOrDefaultAsync(t => t.Id == teamId && t.HackathonId == hackathonId);
            if (team == null) return NotFound("Team not found.");

            if (!Enum.TryParse<TeamStatus>(dto.Status, true, out var newStatus))
            {
                return BadRequest(new { message = "Invalid status value." });
            }

            team.Status = newStatus;
            await _context.SaveChangesAsync();

            await _hubContext.Clients.Group($"hackathon-{hackathonId}")
                .SendAsync("TeamStatusUpdated", teamId, dto.Status);

            return Ok(new { message = "Team status updated successfully." });
        }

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

            await _hubContext.Clients.Group($"hackathon-{hackathonId}")
                .SendAsync("ParticipantCheckInUpdated", memberId, dto.IsPresent);

            return Ok(new { message = "Check-in status updated successfully." });
        }
    }
}