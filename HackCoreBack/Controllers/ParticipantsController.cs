using HackCoreBack.DTOs;
using HackCoreBack.Models;
using HackCoreBack.Hubs;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace HackCoreBack.Controllers
{
    [Route("api/hackathons/{hackathonId}/participants")]
    [ApiController]
    public class ParticipantsController : ControllerBase
    {
        private readonly DbConfig _context;
        private readonly IHubContext<HackathonHub> _hubContext; // <-- ДОДАНО ПОЛЕ ДЛЯ SIGNALR

        public ParticipantsController(DbConfig context, IHubContext<HackathonHub> hubContext)
        {
            _context = context;
            _hubContext = hubContext;
        }

        /// <summary>
        /// Отримання профілю поточного авторизованого учасника всередині хакатону
        /// </summary>
        [HttpGet("me")]
        public async Task<ActionResult<ParticipantProfileDto>> GetMyProfile(Guid hackathonId)
        {
            // Витягуємо ID користувача з токена (перевіряємо як стандартний NameIdentifier, так і оригінальний "sub")
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier) ?? User.FindFirst("sub");
            if (userIdClaim == null || !Guid.TryParse(userIdClaim.Value, out Guid userId))
            {
                return Unauthorized("User is not authenticated.");
            }

            // Шукаємо членство користувача у конкретному хакатоні, підтягуючи глобальний профіль та профіль учасника
            var member = await _context.HackathonMembers
                .Include(m => m.User)
                .Include(m => m.Participant)
                .FirstOrDefaultAsync(m => m.HackathonId == hackathonId && m.UserId == userId);

            if (member == null)
            {
                return NotFound("You are not a member of this hackathon.");
            }

            // Формуємо DTO для відповіді
            var profileDto = new ParticipantProfileDto
            {
                FirstName = member.User.FirstName,
                LastName = member.User.LastName,
                Email = member.User.Email,
                PhoneNumber = member.User.PhoneNumber,
                Birthday = member.User.Birthday,
                Description = member.Participant?.Description ?? string.Empty,
                Skills = member.Participant?.Skills ?? new List<string>()
            };

            return Ok(profileDto);
        }

        /// <summary>
        /// Оновлення інформації "About Me" та списку навичок поточного учасника
        /// </summary>
        [HttpPut("me")]
        public async Task<IActionResult> UpdateMyProfile(Guid hackathonId, [FromBody] UpdateParticipantProfileDto dto)
        {
            if (dto == null)
            {
                return BadRequest("Некоректні дані запиту.");
            }

            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier) ?? User.FindFirst("sub");
            if (userIdClaim == null || !Guid.TryParse(userIdClaim.Value, out Guid userId))
            {
                return Unauthorized();
            }

            // ДОДАНО .Include(m => m.User), щоб завантажити дані користувача (в т.ч. номер телефону)
            var member = await _context.HackathonMembers
                .Include(m => m.User)
                .Include(m => m.Participant)
                .FirstOrDefaultAsync(m => m.HackathonId == hackathonId && m.UserId == userId);

            if (member == null)
            {
                return NotFound("Учасника не знайдено у межах цього хакатону.");
            }

            // Якщо запис у таблиці Participants для цього члена ще не існує, створюємо його
            if (member.Participant == null)
            {
                member.Participant = new Participant
                {
                    MemberId = member.Id,
                    IsPresent = true
                };
                _context.Participants.Add(member.Participant);
            }

            // Оновлюємо лише дозволені для редагування поля
            member.Participant.Description = dto.Description;
            member.Participant.Skills = dto.Skills;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                return StatusCode(500, "Помилка під час збереження даних. Спробуйте пізніше.");
            }

            // Тепер member.User гарантовано існує в пам'яті, і NullReferenceException не виникне
            var profileUpdatePayload = new
            {
                memberId = member.Id,
                description = member.Participant.Description,
                skills = member.Participant.Skills,
                phoneNumber = member.User.PhoneNumber
            };

            // Відправляємо подію всім у цьому хакатоні
            await _hubContext.Clients.Group($"hackathon-{hackathonId}")
                .SendAsync("ParticipantProfileUpdated", profileUpdatePayload);

            return NoContent();
        }
    }
}