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
    [Authorize]
    [Route("api/[controller]")]
    [ApiController]
    public class HackathonsController : ControllerBase
    {
        private readonly DbConfig _context;
        private readonly IHubContext<HackathonHub> _hubContext;

        public HackathonsController(DbConfig context, IHubContext<HackathonHub> hubContext)
        {
            _context = context;
            _hubContext = hubContext;
        }

        private static HackathonLifecycleStatus GetHackathonStatus(DateTime startDate, DateTime endDate)
        {
            var now = DateTime.UtcNow;
            if (now < startDate) return HackathonLifecycleStatus.Upcoming;
            if (now > endDate) return HackathonLifecycleStatus.Completed;
            return HackathonLifecycleStatus.InProgress;
        }

        private string GenerateJoinCode()
        {
            const string chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
            var random = new Random();
            return new string(Enumerable.Repeat(chars, 10)
                .Select(s => s[random.Next(s.Length)]).ToArray());
        }

        [HttpGet]
        public async Task<IActionResult> GetMyHackathons()
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userIdStr)) return Unauthorized();
            var userId = Guid.Parse(userIdStr);

            var userHackathons = await _context.Hackathons
                .Include(h => h.HackathonMembers)
                .Where(h => h.HackathonMembers.Any(hm => hm.UserId == userId))
                .ToListAsync();

            var hackathons = userHackathons.Select(h => new HackathonCardDto
            {
                Id = h.Id,
                Name = h.Name,
                StartDate = h.StartDate,
                EndDate = h.EndDate,
                ParticipantsCount = h.HackathonMembers.Count(hm => hm.Role == MemberRole.Participant),
                UserRole = h.HackathonMembers.First(hm => hm.UserId == userId).Role.ToString(),
                Status = GetHackathonStatus(h.StartDate, h.EndDate)
            }).ToList();

            return Ok(hackathons);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetHackathonDetails(Guid id)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var userId = Guid.Parse(userIdStr!);

            var hackathon = await _context.Hackathons
                .Include(h => h.HackathonMembers)
                .FirstOrDefaultAsync(h => h.Id == id);

            if (hackathon == null) return NotFound(new { message = "Hackathon not found." });

            var member = hackathon.HackathonMembers.FirstOrDefault(hm => hm.UserId == userId);
            if (member == null) return Forbid("You are not a member of this hackathon.");

            int days = hackathon.AllocatedCodingMinutes / 1440;
            int hours = (hackathon.AllocatedCodingMinutes % 1440) / 60;

            var detailDto = new HackathonDetailDto
            {
                Id = hackathon.Id,
                Name = hackathon.Name,
                Description = hackathon.Description,
                ThemeColorHex = hackathon.ThemeColorHex,
                UserRole = member.Role.ToString(),
                Status = GetHackathonStatus(hackathon.StartDate, hackathon.EndDate),
                JoinCode = hackathon.JoinCode,
                StartDate = hackathon.StartDate,
                EndDate = hackathon.EndDate,
                AllocatedCodingDays = days,
                AllocatedCodingHours = hours,
                MaxTeams = hackathon.MaxTeams,
                MaxTeamMembers = hackathon.MaxTeamMembers,
                AreResultsPublished = hackathon.AreResultsPublished,
                ParticipantsCount = hackathon.HackathonMembers.Count(hm => hm.Role == MemberRole.Participant)
            };

            return Ok(detailDto);
        }

        [HttpPost]
        public async Task<IActionResult> CreateHackathon(HackathonCreateDto request)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var userId = Guid.Parse(userIdStr!);

            if (request.StartDate >= request.EndDate)
                return BadRequest(new { message = "End date must be after start date." });

            int totalMinutes = (request.AllocatedCodingDays * 24 * 60) + (request.AllocatedCodingHours * 60);

            string joinCode;
            do
            {
                joinCode = GenerateJoinCode();
            } while (await _context.Hackathons.AnyAsync(h => h.JoinCode == joinCode));

            var hackathon = new Hackathon
            {
                Name = request.Name,
                Description = request.Description,
                ThemeColorHex = request.ThemeColorHex,
                StartDate = request.StartDate.ToUniversalTime(),
                EndDate = request.EndDate.ToUniversalTime(),
                AllocatedCodingMinutes = totalMinutes,
                MaxTeams = request.MaxTeams,
                MaxTeamMembers = request.MaxTeamMembers,
                JoinCode = joinCode,
                AreResultsPublished = false,
                CodingTimerStatus = TimerStatus.NotStarted,
                CreatorId = userId
            };

            var adminMember = new HackathonMember
            {
                UserId = userId,
                Role = MemberRole.Admin
            };

            hackathon.HackathonMembers.Add(adminMember);

            _context.Hackathons.Add(hackathon);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetHackathonDetails), new { id = hackathon.Id }, new { message = "Hackathon created successfully.", id = hackathon.Id, joinCode = joinCode });
        }

        [HttpPost("enter")]
        public async Task<IActionResult> EnterHackathon([FromBody] HackathonEnterDto request)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var userId = Guid.Parse(userIdStr!);

            var hackathon = await _context.Hackathons
                .Include(h => h.HackathonMembers)
                .FirstOrDefaultAsync(h => h.JoinCode == request.JoinCode.ToUpper());

            if (hackathon == null)
                return NotFound(new { message = "Invalid join code." });

            if (hackathon.HackathonMembers.Any(hm => hm.UserId == userId))
                return BadRequest(new { message = "You are already a member of this hackathon." });

            var newMember = new HackathonMember
            {
                UserId = userId,
                HackathonId = hackathon.Id,
                Role = MemberRole.Participant
            };

            var newParticipant = new Participant
            {
                Member = newMember,
                IsPresent = false
            };

            _context.HackathonMembers.Add(newMember);
            _context.Participants.Add(newParticipant);

            await _context.SaveChangesAsync();
            await _hubContext.Clients.All.SendAsync("HackathonUpdated", hackathon.Id);

            return Ok(new { message = "Successfully joined the hackathon!", hackathonId = hackathon.Id });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteHackathon(Guid id)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var userId = Guid.Parse(userIdStr!);

            var hackathon = await _context.Hackathons
                .Include(h => h.HackathonMembers)
                .FirstOrDefaultAsync(h => h.Id == id);

            if (hackathon == null) return NotFound(new { message = "Hackathon not found." });

            var member = hackathon.HackathonMembers.FirstOrDefault(hm => hm.UserId == userId);

            if (member == null || member.Role != MemberRole.Admin)
                return Forbid("Only administrators can delete the hackathon.");

            _context.Hackathons.Remove(hackathon);
            await _context.SaveChangesAsync();
            await _hubContext.Clients.All.SendAsync("HackathonDeleted", id);

            return Ok(new { message = "Hackathon deleted successfully." });
        }

        [HttpPost("{id}/leave")]
        public async Task<IActionResult> LeaveHackathon(Guid id)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var userId = Guid.Parse(userIdStr!);

            var member = await _context.HackathonMembers
                .FirstOrDefaultAsync(hm => hm.HackathonId == id && hm.UserId == userId);

            if (member == null) return NotFound(new { message = "You are not a member of this hackathon." });

            if (member.Role == MemberRole.Admin)
                return BadRequest(new { message = "Admins cannot leave the hackathon. You must delete it or transfer ownership." });

            _context.HackathonMembers.Remove(member);
            await _context.SaveChangesAsync();
            await _hubContext.Clients.All.SendAsync("HackathonUpdated", id);

            return Ok(new { message = "You have left the hackathon." });
        }

        [HttpPut("{id}/settings")]
        public async Task<IActionResult> UpdateSettings(Guid id, [FromBody] HackathonUpdateSettingsDto request)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var userId = Guid.Parse(userIdStr!);

            var hackathon = await _context.Hackathons
                .Include(h => h.HackathonMembers)
                .FirstOrDefaultAsync(h => h.Id == id);

            if (hackathon == null) return NotFound(new { message = "Hackathon not found." });

            var currentMember = hackathon.HackathonMembers.FirstOrDefault(hm => hm.UserId == userId);
            if (currentMember == null || currentMember.Role != MemberRole.Admin)
                return Forbid("Only administrators can update hackathon settings.");

            if (request.StartDate >= request.EndDate)
                return BadRequest(new { message = "End date must be after start date." });

            hackathon.Name = request.Name;
            hackathon.Description = request.Description;
            hackathon.LogoUrl = request.LogoUrl;
            hackathon.ThemeColorHex = request.ThemeColorHex;
            hackathon.StartDate = request.StartDate.ToUniversalTime();
            hackathon.EndDate = request.EndDate.ToUniversalTime();
            hackathon.AreResultsPublished = request.AreResultsPublished;
            hackathon.MaxTeams = request.MaxTeams;
            hackathon.MaxTeamMembers = request.MaxTeamMembers;
            hackathon.AllocatedCodingMinutes = request.AllocatedCodingDays * 24 * 60;

            await _context.SaveChangesAsync();
            await _hubContext.Clients.All.SendAsync("HackathonUpdated", id);

            return Ok(new { message = "Settings updated successfully." });
        }

        [HttpPost("{id}/regenerate-code")]
        public async Task<IActionResult> RegenerateJoinCode(Guid id)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var userId = Guid.Parse(userIdStr!);

            var hackathon = await _context.Hackathons
                .Include(h => h.HackathonMembers)
                .FirstOrDefaultAsync(h => h.Id == id);

            if (hackathon == null) return NotFound(new { message = "Hackathon not found." });

            var currentMember = hackathon.HackathonMembers.FirstOrDefault(hm => hm.UserId == userId);
            if (currentMember == null || currentMember.Role != MemberRole.Admin)
                return Forbid("Only administrators can regenerate the join code.");

            string newJoinCode;
            do
            {
                newJoinCode = GenerateJoinCode();
            } while (await _context.Hackathons.AnyAsync(h => h.JoinCode == newJoinCode));

            hackathon.JoinCode = newJoinCode;
            await _context.SaveChangesAsync();

            await _hubContext.Clients.All.SendAsync("HackathonUpdated", id);

            return Ok(new { message = "Join code regenerated.", joinCode = newJoinCode });
        }

        [HttpPost("{id}/members/add")]
        public async Task<IActionResult> AddCrewMember(Guid id, [FromBody] AddCrewMemberDto request)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var userId = Guid.Parse(userIdStr!);

            var hackathon = await _context.Hackathons
                .Include(h => h.HackathonMembers)
                .FirstOrDefaultAsync(h => h.Id == id);

            if (hackathon == null) return NotFound(new { message = "Hackathon not found." });

            var currentMember = hackathon.HackathonMembers.FirstOrDefault(hm => hm.UserId == userId);
            if (currentMember == null || currentMember.Role != MemberRole.Admin)
                return Forbid("Only administrators can add crew members.");

            if (!Enum.TryParse<MemberRole>(request.Role, true, out var roleToAdd) || roleToAdd == MemberRole.Participant)
                return BadRequest(new { message = "Invalid role. Must be Admin or Manager." });

            var targetUser = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == request.Email.ToLower());
            if (targetUser == null)
                return NotFound(new { message = "User with this email not found in the system." });

            if (hackathon.HackathonMembers.Any(hm => hm.UserId == targetUser.Id))
                return BadRequest(new { message = "User is already a member of this hackathon." });

            var newMember = new HackathonMember
            {
                UserId = targetUser.Id,
                HackathonId = hackathon.Id,
                Role = roleToAdd
            };

            _context.HackathonMembers.Add(newMember);
            await _context.SaveChangesAsync();

            await _hubContext.Clients.All.SendAsync("HackathonUpdated", id);

            return Ok(new { message = "Crew member added successfully." });
        }

        [HttpDelete("{id}/members/{memberUserId}")]
        public async Task<IActionResult> RemoveCrewMember(Guid id, Guid memberUserId)
        {
            var currentUserIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var currentUserId = Guid.Parse(currentUserIdStr!);

            var hackathon = await _context.Hackathons
                .Include(h => h.HackathonMembers)
                .FirstOrDefaultAsync(h => h.Id == id);

            if (hackathon == null) return NotFound(new { message = "Hackathon not found." });

            var currentMember = hackathon.HackathonMembers.FirstOrDefault(hm => hm.UserId == currentUserId);
            if (currentMember == null || currentMember.Role != MemberRole.Admin)
                return Forbid("Only administrators can remove crew members.");

            var memberToRemove = hackathon.HackathonMembers.FirstOrDefault(hm => hm.UserId == memberUserId);
            if (memberToRemove == null) return NotFound(new { message = "Member not found in this hackathon." });

            // ✅ FIX: захищаємо creator від видалення
            if (memberToRemove.UserId == hackathon.CreatorId)
                return BadRequest(new { message = "The creator of the hackathon cannot be removed." });

            if (memberToRemove.Role == MemberRole.Admin)
            {
                var adminCount = hackathon.HackathonMembers.Count(hm => hm.Role == MemberRole.Admin);
                if (adminCount <= 1)
                    return BadRequest(new { message = "Cannot remove the last administrator of the hackathon." });
            }

            _context.HackathonMembers.Remove(memberToRemove);
            await _context.SaveChangesAsync();

            // ✅ FIX: надсилаємо окрему подію для кікнутого юзера
            await _hubContext.Clients.All.SendAsync("UserRemovedFromHackathon", id.ToString(), memberUserId.ToString());
            await _hubContext.Clients.All.SendAsync("HackathonUpdated", id);

            return Ok(new { message = "Crew member removed successfully." });
        }

        [HttpGet("{id}/members")]
        public async Task<IActionResult> GetCrewMembers(Guid id)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var userId = Guid.Parse(userIdStr!);

            var hackathon = await _context.Hackathons
                .Include(h => h.HackathonMembers)
                    .ThenInclude(hm => hm.User)
                .FirstOrDefaultAsync(h => h.Id == id);

            if (hackathon == null) return NotFound(new { message = "Hackathon not found." });

            var currentMember = hackathon.HackathonMembers.FirstOrDefault(hm => hm.UserId == userId);
            if (currentMember == null || currentMember.Role == MemberRole.Participant)
                return Forbid("Only organizers can view the crew list.");

            // ✅ FIX: визначаємо creator через надійне поле CreatorUserId
            var creatorId = hackathon.CreatorId;

            var crew = hackathon.HackathonMembers
                .Where(hm => hm.Role == MemberRole.Admin || hm.Role == MemberRole.Manager)
                .Select(hm => new CrewMemberDto
                {
                    Id = hm.UserId.ToString(),
                    FirstName = hm.User.FirstName,
                    LastName = hm.User.LastName,
                    Email = hm.User.Email,
                    PhoneNumber = hm.User.PhoneNumber,
                    Role = hm.Role.ToString(),
                    IsCreator = hm.UserId == creatorId
                })
                .ToList();

            return Ok(crew);
        }

        [HttpPut("{id}/members/{memberUserId}/role")]
        public async Task<IActionResult> ChangeMemberRole(Guid id, Guid memberUserId, [FromBody] UpdateRoleDto request)
        {
            var currentUserIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var currentUserId = Guid.Parse(currentUserIdStr!);

            var hackathon = await _context.Hackathons
                .Include(h => h.HackathonMembers)
                .FirstOrDefaultAsync(h => h.Id == id);

            if (hackathon == null) return NotFound(new { message = "Hackathon not found." });

            var currentMember = hackathon.HackathonMembers.FirstOrDefault(hm => hm.UserId == currentUserId);
            if (currentMember == null || currentMember.Role != MemberRole.Admin)
                return Forbid("Only administrators can change roles.");

            var targetMember = hackathon.HackathonMembers.FirstOrDefault(hm => hm.UserId == memberUserId);
            if (targetMember == null) return NotFound(new { message = "Member not found in this hackathon." });

            // ✅ FIX: захищаємо creator від зміни ролі через надійне поле
            if (targetMember.UserId == hackathon.CreatorId)
                return BadRequest(new { message = "You cannot change the role of the creator." });

            if (!Enum.TryParse<MemberRole>(request.Role, true, out var newRole) || newRole == MemberRole.Participant)
                return BadRequest(new { message = "Invalid role. Must be Admin or Manager." });

            if (targetMember.Role == MemberRole.Admin && newRole != MemberRole.Admin)
            {
                var adminCount = hackathon.HackathonMembers.Count(hm => hm.Role == MemberRole.Admin);
                if (adminCount <= 1)
                    return BadRequest(new { message = "Cannot remove the last administrator of the hackathon." });
            }

            targetMember.Role = newRole;
            await _context.SaveChangesAsync();

            await _hubContext.Clients.All.SendAsync("HackathonUpdated", id);

            return Ok(new { message = "Role updated successfully." });
        }
    }
}