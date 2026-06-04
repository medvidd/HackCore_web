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
    [Route("api/hackathons/{hackathonId}/schedule")]
    [Authorize]
    public class ScheduleController : ControllerBase
    {
        private readonly DbConfig _context;
        private readonly IHubContext<HackathonHub> _hubContext;

        public ScheduleController(DbConfig context, IHubContext<HackathonHub> hubContext)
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
        public async Task<IActionResult> GetSchedule(Guid hackathonId)
        {
            var events = await _context.Schedules
                .Where(s => s.HackathonId == hackathonId)
                .OrderBy(s => s.Order) // Сортуємо за порядком, а не тільки за часом
                .Select(s => new ScheduleEventDto
                {
                    Id = s.Id,
                    Title = s.Title,
                    Description = s.Description,
                    EventType = s.EventType.ToString().ToLower(), // Повертаємо як "general", "meal" тощо
                    StartTime = s.StartTime,
                    EndTime = s.EndTime,
                    Order = s.Order
                })
                .ToListAsync();

            return Ok(events);
        }

        [HttpPost]
        public async Task<IActionResult> CreateEvent(Guid hackathonId, [FromBody] SaveScheduleEventDto dto)
        {
            if (!await IsOrganizerAsync(hackathonId)) return Forbid();

            if (!Enum.TryParse<EventType>(dto.EventType, true, out var eventType))
                return BadRequest("Invalid Event Type.");

            var newEvent = new Schedule
            {
                Id = Guid.NewGuid(),
                HackathonId = hackathonId,
                Title = dto.Title,
                Description = dto.Description,
                EventType = eventType,
                StartTime = dto.StartTime,
                EndTime = dto.EndTime,
                Order = dto.Order
            };

            _context.Schedules.Add(newEvent);
            await _context.SaveChangesAsync();

            await _hubContext.Clients.Group($"hackathon-{hackathonId}").SendAsync("ScheduleUpdated");

            return Ok(new { message = "Event created successfully.", eventId = newEvent.Id });
        }

        [HttpPut("{eventId}")]
        public async Task<IActionResult> UpdateEvent(Guid hackathonId, Guid eventId, [FromBody] SaveScheduleEventDto dto)
        {
            if (!await IsOrganizerAsync(hackathonId)) return Forbid();

            var scheduleEvent = await _context.Schedules.FirstOrDefaultAsync(s => s.Id == eventId && s.HackathonId == hackathonId);
            if (scheduleEvent == null) return NotFound("Event not found.");

            if (!Enum.TryParse<EventType>(dto.EventType, true, out var eventType))
                return BadRequest("Invalid Event Type.");

            scheduleEvent.Title = dto.Title;
            scheduleEvent.Description = dto.Description;
            scheduleEvent.EventType = eventType;
            scheduleEvent.StartTime = dto.StartTime;
            scheduleEvent.EndTime = dto.EndTime;

            await _context.SaveChangesAsync();
            await _hubContext.Clients.Group($"hackathon-{hackathonId}").SendAsync("ScheduleUpdated");

            return Ok(new { message = "Event updated successfully." });
        }

        [HttpDelete("{eventId}")]
        public async Task<IActionResult> DeleteEvent(Guid hackathonId, Guid eventId)
        {
            if (!await IsOrganizerAsync(hackathonId)) return Forbid();

            var scheduleEvent = await _context.Schedules.FirstOrDefaultAsync(s => s.Id == eventId && s.HackathonId == hackathonId);
            if (scheduleEvent == null) return NotFound("Event not found.");

            _context.Schedules.Remove(scheduleEvent);
            await _context.SaveChangesAsync();

            await _hubContext.Clients.Group($"hackathon-{hackathonId}").SendAsync("ScheduleUpdated");

            return Ok(new { message = "Event deleted successfully." });
        }

        [HttpPatch("reorder")]
        public async Task<IActionResult> ReorderSchedule(Guid hackathonId, [FromBody] ReorderScheduleDto dto)
        {
            if (!await IsOrganizerAsync(hackathonId)) return Forbid();

            var eventIds = dto.Orders.Select(o => o.EventId).ToList();
            var eventsToUpdate = await _context.Schedules
                .Where(s => s.HackathonId == hackathonId && eventIds.Contains(s.Id))
                .ToListAsync();

            foreach (var scheduleEvent in eventsToUpdate)
            {
                var newOrderInfo = dto.Orders.First(o => o.EventId == scheduleEvent.Id);
                scheduleEvent.Order = newOrderInfo.NewOrder;
            }

            await _context.SaveChangesAsync();

            // Сповіщаємо учасників, щоб у них теж перемалювався графік
            await _hubContext.Clients.Group($"hackathon-{hackathonId}").SendAsync("ScheduleUpdated");

            return Ok(new { message = "Schedule reordered successfully." });
        }
    }
}