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
    [Route("api/hackathons/{hackathonId}/tracks")]
    [Authorize]
    public class TracksController : ControllerBase
    {
        private readonly DbConfig _context;
        private readonly IHubContext<HackathonHub> _hubContext;

        public TracksController(DbConfig context, IHubContext<HackathonHub> hubContext)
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
        public async Task<IActionResult> GetTracks(Guid hackathonId)
        {
            var tracks = await _context.HackathonTracks
                .Include(t => t.Category)
                .Where(t => t.HackathonId == hackathonId)
                .Select(t => new TrackDto
                {
                    Id = t.Id,
                    Name = t.Category.Name,
                    QualificationGuidelines = t.QualificationGuidelines,
                    MainTaskGuidelines = t.MainTaskGuidelines,
                    QualificationDeadline = t.QualificationDeadline
                })
                .ToListAsync();

            return Ok(tracks);
        }

        [HttpPost]
        public async Task<IActionResult> CreateTrack(Guid hackathonId, [FromBody] CreateTrackDto dto)
        {
            if (!await IsOrganizerAsync(hackathonId)) return Forbid("Only organizers can manage tracks.");

            // Логіка роботи з глобальним словником категорій
            var categoryNameLower = dto.Name.Trim().ToLower();
            var category = await _context.Categories
                .FirstOrDefaultAsync(c => c.Name.ToLower() == categoryNameLower);

            if (category == null)
            {
                category = new Category { Id = Guid.NewGuid(), Name = dto.Name.Trim() };
                _context.Categories.Add(category);
            }

            var track = new HackathonTrack
            {
                Id = Guid.NewGuid(),
                HackathonId = hackathonId,
                Category = category
            };

            _context.HackathonTracks.Add(track);
            await _context.SaveChangesAsync();

            await _hubContext.Clients.Group($"hackathon-{hackathonId}").SendAsync("TracksUpdated");

            return Ok(new TrackDto { Id = track.Id, Name = category.Name });
        }

        [HttpPut("{trackId}/name")]
        public async Task<IActionResult> UpdateTrackName(Guid hackathonId, Guid trackId, [FromBody] UpdateTrackNameDto dto)
        {
            if (!await IsOrganizerAsync(hackathonId)) return Forbid();

            var track = await _context.HackathonTracks.FirstOrDefaultAsync(t => t.Id == trackId && t.HackathonId == hackathonId);
            if (track == null) return NotFound("Track not found.");

            var categoryNameLower = dto.Name.Trim().ToLower();
            var category = await _context.Categories
                .FirstOrDefaultAsync(c => c.Name.ToLower() == categoryNameLower);

            if (category == null)
            {
                category = new Category { Id = Guid.NewGuid(), Name = dto.Name.Trim() };
                _context.Categories.Add(category);
            }

            // Переприв'язуємо трек до нової (або існуючої) категорії
            track.Category = category;
            await _context.SaveChangesAsync();

            await _hubContext.Clients.Group($"hackathon-{hackathonId}").SendAsync("TracksUpdated");

            return Ok(new { message = "Track name updated successfully." });
        }

        [HttpPut("{trackId}/guidelines")]
        public async Task<IActionResult> UpdateGuidelines(Guid hackathonId, Guid trackId, [FromBody] UpdateTrackGuidelinesDto dto)
        {
            if (!await IsOrganizerAsync(hackathonId)) return Forbid();

            var track = await _context.HackathonTracks.FirstOrDefaultAsync(t => t.Id == trackId && t.HackathonId == hackathonId);
            if (track == null) return NotFound("Track not found.");

            track.QualificationGuidelines = dto.QualificationGuidelines;
            track.MainTaskGuidelines = dto.MainTaskGuidelines;
            track.QualificationDeadline = dto.QualificationDeadline;

            await _context.SaveChangesAsync();
            await _hubContext.Clients.Group($"hackathon-{hackathonId}").SendAsync("TrackGuidelinesUpdated", trackId);

            return Ok(new { message = "Guidelines saved successfully." });
        }

        [HttpDelete("{trackId}")]
        public async Task<IActionResult> DeleteTrack(Guid hackathonId, Guid trackId)
        {
            if (!await IsOrganizerAsync(hackathonId)) return Forbid();

            var track = await _context.HackathonTracks.FirstOrDefaultAsync(t => t.Id == trackId && t.HackathonId == hackathonId);
            if (track == null) return NotFound("Track not found.");

            _context.HackathonTracks.Remove(track);
            await _context.SaveChangesAsync();

            await _hubContext.Clients.Group($"hackathon-{hackathonId}").SendAsync("TracksUpdated");

            return Ok(new { message = "Track deleted successfully." });
        }
    }
}