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
        private readonly IHubContext<HackathonHub> _hubContext; 

        public ParticipantsController(DbConfig context, IHubContext<HackathonHub> hubContext)
        {
            _context = context;
            _hubContext = hubContext;
        }

        [HttpGet("me")]
        public async Task<ActionResult<ParticipantProfileDto>> GetMyProfile(Guid hackathonId)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier) ?? User.FindFirst("sub");
            if (userIdClaim == null || !Guid.TryParse(userIdClaim.Value, out Guid userId))
            {
                return Unauthorized("User is not authenticated.");
            }

            var member = await _context.HackathonMembers
                .Include(m => m.User)
                .Include(m => m.Participant)
                .FirstOrDefaultAsync(m => m.HackathonId == hackathonId && m.UserId == userId);

            if (member == null)
            {
                return NotFound("You are not a member of this hackathon.");
            }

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

        [HttpPut("me")]
        public async Task<IActionResult> UpdateMyProfile(Guid hackathonId, [FromBody] UpdateParticipantProfileDto dto)
        {
            if (dto == null)
            {
                return BadRequest("Incorrect request data.");
            }

            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier) ?? User.FindFirst("sub");
            if (userIdClaim == null || !Guid.TryParse(userIdClaim.Value, out Guid userId))
            {
                return Unauthorized();
            }

            var member = await _context.HackathonMembers
                .Include(m => m.User)
                .Include(m => m.Participant)
                .FirstOrDefaultAsync(m => m.HackathonId == hackathonId && m.UserId == userId);

            if (member == null)
            {
                return NotFound("No participant was found within this hackathon.");
            }

            if (member.Participant == null)
            {
                member.Participant = new Participant
                {
                    MemberId = member.Id,
                    IsPresent = true
                };
                _context.Participants.Add(member.Participant);
            }

            member.Participant.Description = dto.Description;
            member.Participant.Skills = dto.Skills;

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException)
            {
                return StatusCode(500, "Error saving data. Please try again later.");
            }

            var profileUpdatePayload = new
            {
                memberId = member.Id,
                description = member.Participant.Description,
                skills = member.Participant.Skills,
                phoneNumber = member.User.PhoneNumber
            };

            await _hubContext.Clients.Group($"hackathon-{hackathonId}")
                .SendAsync("ParticipantProfileUpdated", profileUpdatePayload);

            return NoContent();
        }
    }
}