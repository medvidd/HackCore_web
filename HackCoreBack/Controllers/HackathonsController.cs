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

            // КРОК 1: Витягуємо хакатони та всіх їхніх учасників з БД 
            // (Без Select! Тому EF Core не намагатиметься перекладати роботу з Enum на SQL)
            var userHackathons = await _context.Hackathons
                .Include(h => h.HackathonMembers)
                .Where(h => h.HackathonMembers.Any(hm => hm.UserId == userId))
                .ToListAsync();

            // КРОК 2: Рахуємо учасників і мапимо DTO вже у пам'яті сервера (C#)
            var hackathons = userHackathons.Select(h => new HackathonCardDto
            {
                Id = h.Id,
                Name = h.Name,
                StartDate = h.StartDate,
                EndDate = h.EndDate,
                // Оскільки дані вже в пам'яті, цей Count працює як звичайний C# код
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
                CodingTimerStatus = TimerStatus.NotStarted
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
    }
}