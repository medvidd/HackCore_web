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
    [Route("api/hackathons/{hackathonId}/team-hub")]
    [Authorize]
    public class TeamHubController : ControllerBase
    {
        private readonly DbConfig _context;
        private readonly IHubContext<HackathonHub> _hubContext;

        public TeamHubController(DbConfig context, IHubContext<HackathonHub> hubContext)
        {
            _context = context;
            _hubContext = hubContext;
        }

        // ======================================================================
        // ДОПОМІЖНІ МЕТОДИ
        // ======================================================================
        private async Task<Participant?> GetCurrentParticipantAsync(Guid hackathonId)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
            if (!Guid.TryParse(userIdStr, out var userId)) return null;

            return await _context.Participants
                .Include(p => p.Member).ThenInclude(m => m.User)
                .FirstOrDefaultAsync(p => p.Member.HackathonId == hackathonId && p.Member.UserId == userId);
        }

        private bool IsCaptain(Participant p) => p.RoleInTeam != null && p.RoleInTeam.Equals("Captain", StringComparison.OrdinalIgnoreCase);

        // ======================================================================
        // 1. GET: Списки для Lone Wolf
        // ======================================================================

        [HttpGet("teams")]
        public async Task<IActionResult> GetOpenTeams(Guid hackathonId)
        {
            var hackathon = await _context.Hackathons.FindAsync(hackathonId);
            if (hackathon == null) return NotFound();

            var teams = await _context.Teams
                .Include(t => t.Track).ThenInclude(tr => tr.Category)
                .Include(t => t.Participants)
                .Where(t => t.HackathonId == hackathonId && t.IsLookingForMembers)
                .Select(t => new TeamHubCardDto
                {
                    Id = t.Id,
                    Name = t.Name,
                    TrackName = t.Track != null ? t.Track.Category.Name : "Any Track",
                    MemberCount = t.Participants.Count,
                    MaxMembers = hackathon.MaxTeamMembers,
                    Description = t.Description ?? "", 
                    LookingForSkills = t.LookingForSkills ?? new List<string>()
                })
                .ToListAsync();

            return Ok(teams);
        }

        [HttpGet("hackers")]
        public async Task<IActionResult> GetLoneWolves(Guid hackathonId)
        {
            var hackers = await _context.Participants
                .Include(p => p.Member).ThenInclude(m => m.User)
                .Where(p => p.TeamId == null && p.Member.HackathonId == hackathonId && p.Member.Role == MemberRole.Participant)
                .Select(p => new HackerProfileCardDto
                {
                    MemberId = p.MemberId,
                    FirstName = p.Member.User.FirstName,
                    LastName = p.Member.User.LastName,
                    Email = p.Member.User.Email,
                    PhoneNumber = p.Member.User.PhoneNumber,
                    Birthday = p.Member.User.Birthday,
                    Skills = p.Skills ?? new List<string>(),
                    Description = p.Description ?? "No description provided."
                })
                .ToListAsync();

            return Ok(hackers);
        }

        // ======================================================================
        // 2. GET: Мої запити (Double-Shake)
        // ======================================================================

        [HttpGet("my-requests")]
        public async Task<IActionResult> GetMyRequests(Guid hackathonId)
        {
            var participant = await GetCurrentParticipantAsync(hackathonId);
            if (participant == null) return Unauthorized();

            var requests = await _context.TeamJoinRequests
                .Include(r => r.Team).ThenInclude(t => t.Participants).ThenInclude(p => p.Member).ThenInclude(m => m.User)
                .Where(r => r.MemberId == participant.MemberId)
                .ToListAsync();

            var result = new MyMatchmakingRequestsDto();

            foreach (var req in requests)
            {
                // Надіслані заявки
                if (req.SenderType == RequestSender.Candidate && (req.Status == RequestStatus.Pending || req.Status == RequestStatus.Rejected))
                {
                    result.Sent.Add(new SentRequestDto
                    {
                        Id = req.Id,
                        TeamId = req.TeamId,
                        TeamName = req.Team.Name,
                        Status = req.Status.ToString().ToLower(),
                        Message = req.Message,
                        CreatedAt = req.CreatedAt
                    });
                }
                // Вхідні запрошення (якщо капітан схвалив запит АБО капітан сам надіслав запрошення)
                else if (req.Status == RequestStatus.ApprovedByCaptain)
                {
                    var captain = req.Team.Participants.FirstOrDefault(IsCaptain);
                    result.Invitations.Add(new TeamInvitationDto
                    {
                        Id = req.Id,
                        TeamId = req.TeamId,
                        TeamName = req.Team.Name,
                        TeamCaptain = captain != null ? $"{captain.Member.User.FirstName} {captain.Member.User.LastName}" : "Captain",
                        Message = req.Message,
                        CreatedAt = req.CreatedAt
                    });
                }
            }

            return Ok(result);
        }

        [HttpGet("incoming-requests")]
        public async Task<IActionResult> GetIncomingRequests(Guid hackathonId)
        {
            var participant = await GetCurrentParticipantAsync(hackathonId);
            if (participant == null || participant.TeamId == null) return Forbid();

            var requests = await _context.TeamJoinRequests
                .Include(r => r.Member).ThenInclude(m => m.Member).ThenInclude(hm => hm.User)
                .Where(r => r.TeamId == participant.TeamId && r.Status == RequestStatus.Pending)
                .Select(r => new IncomingJoinRequestDto
                {
                    Id = r.Id,
                    MemberId = r.MemberId,
                    UserName = $"{r.Member.Member.User.FirstName} {r.Member.Member.User.LastName}",
                    UserEmail = r.Member.Member.User.Email,
                    UserPhoneNumber = r.Member.Member.User.PhoneNumber,
                    UserBirthday = r.Member.Member.User.Birthday,
                    UserSkills = r.Member.Skills ?? new List<string>(),
                    UserDescription = r.Member.Description ?? "",
                    Message = r.Message,
                    CreatedAt = r.CreatedAt
                })
                .ToListAsync();

            return Ok(requests);
        }

        [HttpGet("my-team")]
        public async Task<IActionResult> GetMyTeamDetails(Guid hackathonId)
        {
            var participant = await GetCurrentParticipantAsync(hackathonId);

            // Якщо юзер не знайшовся або в нього немає команди — повертаємо 404
            if (participant == null || participant.TeamId == null)
                return NotFound(new { message = "You don't have a team yet." });

            var team = await _context.Teams
                .Include(t => t.Track).ThenInclude(tr => tr.Category)
                .Include(t => t.Participants).ThenInclude(p => p.Member).ThenInclude(m => m.User)
                .FirstOrDefaultAsync(t => t.Id == participant.TeamId);

            if (team == null) return NotFound();

            var response = new
            {
                Id = team.Id,
                Name = team.Name,
                TrackName = team.Track != null ? team.Track.Category.Name : "Any Track",
                IsLookingForMembers = team.IsLookingForMembers,
                Description = team.Description ?? "",
                LookingForSkills = team.LookingForSkills ?? new List<string>(),
                MemberCount = team.Participants.Count,
                MaxMembers = (await _context.Hackathons.FindAsync(hackathonId))?.MaxTeamMembers ?? 5,
                IsCurrentUserCaptain = IsCaptain(participant),
                Members = team.Participants.Select(p => new
                {
                    Id = p.MemberId,
                    Name = $"{p.Member.User.FirstName} {p.Member.User.LastName}",
                    Role = p.RoleInTeam ?? "Member",
                    Skills = p.Skills ?? new List<string>(),
                    Description = p.Description ?? "",
                    IsCurrentUser = p.MemberId == participant.MemberId
                }).ToList()
            };

            return Ok(response);
        }

        // ======================================================================
        // 3. MATCHMAKING: ДІЇ З ЗАПИТАМИ (Send, Approve, Reject, Accept)
        // ======================================================================

        [HttpPost("requests/send")]
        public async Task<IActionResult> SendJoinRequest(Guid hackathonId, [FromBody] CreateJoinRequestDto dto)
        {
            var participant = await GetCurrentParticipantAsync(hackathonId);
            if (participant == null || participant.TeamId != null) return BadRequest("You are already in a team.");

            var request = new TeamJoinRequest
            {
                Id = Guid.NewGuid(),
                TeamId = dto.TeamId,
                MemberId = participant.MemberId,
                Message = dto.Message,
                Status = RequestStatus.Pending,
                SenderType = RequestSender.Candidate,
                CreatedAt = DateTime.UtcNow
            };

            _context.TeamJoinRequests.Add(request);
            await _context.SaveChangesAsync();

            // Сповіщаємо команду про нову заявку
            await _hubContext.Clients.Group($"team-{dto.TeamId}").SendAsync("HubIncomingRequestReceived");

            return Ok(new { message = "Request sent successfully." });
        }

        [HttpPost("requests/invite")]
        public async Task<IActionResult> InviteHacker(Guid hackathonId, [FromBody] CreateJoinRequestDto dto)
        {
            var captain = await GetCurrentParticipantAsync(hackathonId);
            if (captain == null || captain.TeamId == null || !IsCaptain(captain)) return Forbid();

            var targetParticipant = await _context.Participants.Include(p => p.Member).FirstOrDefaultAsync(p => p.MemberId == dto.TeamId); // Тут dto.TeamId ми перевикористовуємо як MemberId цілі (щоб не плодити DTO)
            if (targetParticipant == null || targetParticipant.TeamId != null) return BadRequest("User is already in a team.");

            var request = new TeamJoinRequest
            {
                Id = Guid.NewGuid(),
                TeamId = captain.TeamId.Value,
                MemberId = targetParticipant.MemberId,
                Message = dto.Message,
                Status = RequestStatus.ApprovedByCaptain, // Одразу схвалено капітаном, бо він ініціатор
                SenderType = RequestSender.Team,
                CreatedAt = DateTime.UtcNow
            };

            _context.TeamJoinRequests.Add(request);
            await _context.SaveChangesAsync();

            await _hubContext.Clients.Group($"user-{targetParticipant.Member.UserId}").SendAsync("HubInvitationReceived");

            return Ok(new { message = "Invitation sent successfully." });
        }

        [HttpPost("requests/{requestId}/captain-approve")]
        public async Task<IActionResult> CaptainApproveRequest(Guid hackathonId, Guid requestId)
        {
            var captain = await GetCurrentParticipantAsync(hackathonId);
            if (captain == null || captain.TeamId == null || !IsCaptain(captain)) return Forbid();

            var request = await _context.TeamJoinRequests.Include(r => r.Member).ThenInclude(m => m.Member).FirstOrDefaultAsync(r => r.Id == requestId && r.TeamId == captain.TeamId);
            if (request == null) return NotFound();

            // Змінюємо статус (Запит стає Запрошенням)
            request.Status = RequestStatus.ApprovedByCaptain;
            await _context.SaveChangesAsync();

            // Сповіщаємо кандидата
            await _hubContext.Clients.Group($"user-{request.Member.Member.UserId}").SendAsync("HubInvitationReceived");

            return Ok(new { message = "Request approved. Awaiting candidate confirmation." });
        }

        [HttpPost("requests/{requestId}/hacker-accept")]
        public async Task<IActionResult> HackerAcceptInvitation(Guid hackathonId, Guid requestId)
        {
            var participant = await GetCurrentParticipantAsync(hackathonId);
            if (participant == null || participant.TeamId != null) return BadRequest("Already in a team.");

            var request = await _context.TeamJoinRequests.FirstOrDefaultAsync(r => r.Id == requestId && r.MemberId == participant.MemberId);
            if (request == null || request.Status != RequestStatus.ApprovedByCaptain) return NotFound();

            // 1. Додаємо юзера в команду
            participant.TeamId = request.TeamId;
            participant.RoleInTeam = "Member";

            // 2. Видаляємо всі інші незавершені запити цього юзера (бо він вже в команді)
            var otherRequests = await _context.TeamJoinRequests.Where(r => r.MemberId == participant.MemberId).ToListAsync();
            _context.TeamJoinRequests.RemoveRange(otherRequests);

            await _context.SaveChangesAsync();

            // Сповіщаємо команду та оновлюємо загальну дошку
            await _hubContext.Clients.Group($"team-{request.TeamId}").SendAsync("HubTeamMemberJoined", participant.MemberId);
            await _hubContext.Clients.Group($"hackathon-{hackathonId}").SendAsync("HubTeamsListUpdated");

            return Ok(new { message = "Successfully joined the team." });
        }

        [HttpPost("requests/{requestId}/captain-reject")]
        public async Task<IActionResult> CaptainReject(Guid hackathonId, Guid requestId)
        {
            var captain = await GetCurrentParticipantAsync(hackathonId);
            if (captain == null || captain.TeamId == null || !IsCaptain(captain)) return Forbid();

            // Підтягуємо Member, щоб знати, кому відправити SignalR
            var request = await _context.TeamJoinRequests
                .Include(r => r.Member).ThenInclude(m => m.Member)
                .FirstOrDefaultAsync(r => r.Id == requestId && r.TeamId == captain.TeamId);

            if (request != null)
            {
                request.Status = RequestStatus.Rejected;
                await _context.SaveChangesAsync();

                // ВІДПРАВЛЯЄМО СИГНАЛ КАНДИДАТУ! (Використовуємо той самий івент, він змушує фронт оновити запити)
                await _hubContext.Clients.Group($"user-{request.Member.Member.UserId}").SendAsync("HubInvitationReceived");
            }
            return Ok();
        }

        [HttpDelete("requests/{requestId}/cancel")]
        public async Task<IActionResult> CancelOrDeclineRequest(Guid hackathonId, Guid requestId)
        {
            var participant = await GetCurrentParticipantAsync(hackathonId);
            if (participant == null) return Unauthorized();

            var request = await _context.TeamJoinRequests.FirstOrDefaultAsync(r => r.Id == requestId && r.MemberId == participant.MemberId);
            if (request != null)
            {
                // Зберігаємо ID команди ПЕРЕД тим, як видалити запит
                var targetTeamId = request.TeamId;

                _context.TeamJoinRequests.Remove(request);
                await _context.SaveChangesAsync();

                // ВІДПРАВЛЯЄМО СИГНАЛ КОМАНДІ:
                // Використовуємо той самий івент, він просто змусить капітана перезавантажити список заявок
                await _hubContext.Clients.Group($"team-{targetTeamId}").SendAsync("HubIncomingRequestReceived");
            }
            return Ok();
        }

        // ======================================================================
        // 4. ДІЇ З КОМАНДОЮ (Створити, Змінити, Видалити, Вигнати, Покинути)
        // ======================================================================

        [HttpPost("teams")]
        public async Task<IActionResult> CreateTeam(Guid hackathonId, [FromBody] CreateHubTeamDto dto)
        {
            var participant = await GetCurrentParticipantAsync(hackathonId);
            if (participant == null || participant.TeamId != null) return BadRequest("Leave your current team first.");

            var team = new Team
            {
                Id = Guid.NewGuid(),
                HackathonId = hackathonId,
                TrackId = dto.TrackId,
                Name = dto.Name,
                IsLookingForMembers = true,
                Status = TeamStatus.Pending,
                LookingForSkills = dto.LookingForSkills
            };

            _context.Teams.Add(team);

            // Робимо творця капітаном
            participant.TeamId = team.Id;
            participant.RoleInTeam = "Captain";

            await _context.SaveChangesAsync();
            await _hubContext.Clients.Group($"hackathon-{hackathonId}").SendAsync("HubTeamsListUpdated");

            return Ok(new { message = "Team created successfully.", teamId = team.Id });
        }

        [HttpPut("teams")]
        public async Task<IActionResult> UpdateTeamSettings(Guid hackathonId, [FromBody] UpdateHubTeamDto dto)
        {
            var captain = await GetCurrentParticipantAsync(hackathonId);
            if (captain == null || captain.TeamId == null || !IsCaptain(captain)) return Forbid();

            var team = await _context.Teams.FindAsync(captain.TeamId);
            if (team == null) return NotFound();

            team.Name = dto.Name;
            team.TrackId = dto.TrackId;
            team.Description = dto.Description; // ТЕПЕР ЦЕ ПРАЦЮЄ
            team.LookingForSkills = dto.LookingForSkills ?? new List<string>();

            // ПРИМУСОВО вказуємо EF Core, що масив JSON змінився
            _context.Entry(team).Property(t => t.LookingForSkills).IsModified = true;

            await _context.SaveChangesAsync();
            await _hubContext.Clients.Group($"hackathon-{hackathonId}").SendAsync("HubTeamsListUpdated");
            await _hubContext.Clients.Group($"team-{team.Id}").SendAsync("HubTeamSettingsUpdated");

            return Ok();
        }

        [HttpPatch("teams/toggle-recruiting")]
        public async Task<IActionResult> ToggleRecruiting(Guid hackathonId)
        {
            var captain = await GetCurrentParticipantAsync(hackathonId);
            if (captain == null || captain.TeamId == null || !IsCaptain(captain)) return Forbid();

            var team = await _context.Teams.FindAsync(captain.TeamId);
            if (team != null)
            {
                team.IsLookingForMembers = !team.IsLookingForMembers;
                await _context.SaveChangesAsync();
                await _hubContext.Clients.Group($"hackathon-{hackathonId}").SendAsync("HubTeamsListUpdated");
            }
            return Ok();
        }

        [HttpDelete("members/{memberId}")]
        public async Task<IActionResult> KickMember(Guid hackathonId, Guid memberId)
        {
            var captain = await GetCurrentParticipantAsync(hackathonId);
            if (captain == null || captain.TeamId == null || !IsCaptain(captain)) return Forbid();

            var target = await _context.Participants.Include(p => p.Member).FirstOrDefaultAsync(p => p.MemberId == memberId && p.TeamId == captain.TeamId);
            if (target == null || target.MemberId == captain.MemberId) return BadRequest("Cannot kick yourself or non-member.");

            target.TeamId = null;
            target.RoleInTeam = null;

            // Відкриваємо пошук людей, якщо вигнали когось
            var team = await _context.Teams.FindAsync(captain.TeamId);
            if (team != null) team.IsLookingForMembers = true;

            await _context.SaveChangesAsync();

            await _hubContext.Clients.Group($"team-{captain.TeamId}").SendAsync("HubTeamMemberKicked", memberId);
            await _hubContext.Clients.Group($"user-{target.Member.UserId}").SendAsync("HubYouWereKicked");
            await _hubContext.Clients.Group($"hackathon-{hackathonId}").SendAsync("HubTeamsListUpdated");

            return Ok();
        }

        [HttpPost("leave")]
        public async Task<IActionResult> LeaveTeam(Guid hackathonId)
        {
            var participant = await GetCurrentParticipantAsync(hackathonId);
            if (participant == null || participant.TeamId == null) return BadRequest("You are not in a team.");

            var teamId = participant.TeamId.Value;
            var isCaptain = IsCaptain(participant);

            participant.TeamId = null;
            participant.RoleInTeam = null;

            var remainingMembers = await _context.Participants.Where(p => p.TeamId == teamId && p.MemberId != participant.MemberId).ToListAsync();

            if (!remainingMembers.Any())
            {
                // Видаляємо команду, якщо вона порожня
                var team = await _context.Teams.FindAsync(teamId);
                if (team != null) _context.Teams.Remove(team);
            }
            else if (isCaptain)
            {
                // Передаємо капітанство першому ліпшому
                remainingMembers.First().RoleInTeam = "Captain";
            }

            await _context.SaveChangesAsync();

            await _hubContext.Clients.Group($"team-{teamId}").SendAsync("HubTeamMemberLeft", participant.MemberId);
            await _hubContext.Clients.Group($"hackathon-{hackathonId}").SendAsync("HubTeamsListUpdated");

            return Ok();
        }
    }
}