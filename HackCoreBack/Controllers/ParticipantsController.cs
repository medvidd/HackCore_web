using HackCoreBack.DTOs;
using HackCoreBack.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace HackCoreBack.Controllers
{
    [Route("api/hackathons/{hackathonId}/participants")]
    [ApiController]
    public class ParticipantsController : ControllerBase
    {
        private readonly DbConfig _context;

        public ParticipantsController(DbConfig context)
        {
            _context = context;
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
                return BadRequest("Invalid request data.");
            }

            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier) ?? User.FindFirst("sub");
            if (userIdClaim == null || !Guid.TryParse(userIdClaim.Value, out Guid userId))
            {
                return Unauthorized();
            }

            // Шукаємо зв'язку хакатону та користувача
            var member = await _context.HackathonMembers
                .Include(m => m.Participant)
                .FirstOrDefaultAsync(m => m.HackathonId == hackathonId && m.UserId == userId);

            if (member == null)
            {
                return NotFound("Participant not found in this hackathon.");
            }

            // Якщо запис у таблиці Participants для цього члена ще не існує, створюємо його
            if (member.Participant == null)
            {
                member.Participant = new Participant
                {
                    MemberId = member.Id,
                    IsPresent = true // Значення за замовчуванням для присутності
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
                return StatusCode(500, "Error occurred while saving data. Please try again later.");
            }

            return NoContent();
        }
    }
}