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
    [Route("api/hackathons/{hackathonId}/judging")]
    [Authorize]
    public class JudgingController : ControllerBase
    {
        private readonly DbConfig _context;
        private readonly IHubContext<HackathonHub> _hubContext;

        public JudgingController(DbConfig context, IHubContext<HackathonHub> hubContext)
        {
            _context = context;
            _hubContext = hubContext;
        }

        // --- ДОПОМІЖНИЙ МЕТОД: Отримання ролі юзера ---
        private async Task<HackathonMember?> GetCurrentMemberAsync(Guid hackathonId)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
            if (!Guid.TryParse(userIdStr, out var userId)) return null;

            return await _context.HackathonMembers
                .Include(m => m.User)
                .FirstOrDefaultAsync(m => m.HackathonId == hackathonId && m.UserId == userId);
        }

        // ======================================================================
        // 1. CRITERIA SETUP (Тільки для Admin)
        // ======================================================================

        [HttpGet("criteria")]
        public async Task<IActionResult> GetCriteria(Guid hackathonId)
        {
            var member = await GetCurrentMemberAsync(hackathonId);
            if (member == null || member.Role == MemberRole.Participant) return Forbid();

            var criteria = await _context.JudgingCriteria
                .Where(c => c.HackathonId == hackathonId)
                .Select(c => new JudgingCriterionDto
                {
                    Id = c.Id,
                    TrackId = c.TrackId,
                    Name = c.Name,
                    MaxPoints = c.MaxPoints
                })
                .ToListAsync();

            return Ok(criteria);
        }

        [HttpPost("criteria")]
        public async Task<IActionResult> CreateCriterion(Guid hackathonId, [FromBody] CreateCriterionDto dto)
        {
            var member = await GetCurrentMemberAsync(hackathonId);
            if (member == null || member.Role != MemberRole.Admin)
                return Forbid("Only administrators can manage judging criteria.");

            var trackExists = await _context.HackathonTracks.AnyAsync(t => t.Id == dto.TrackId && t.HackathonId == hackathonId);
            if (!trackExists) return BadRequest("Invalid Track ID.");

            var criterion = new JudgingCriterion
            {
                Id = Guid.NewGuid(),
                HackathonId = hackathonId,
                TrackId = dto.TrackId,
                Name = dto.Name,
                MaxPoints = dto.MaxPoints
            };

            _context.JudgingCriteria.Add(criterion);
            await _context.SaveChangesAsync();

            await _hubContext.Clients.Group($"hackathon-{hackathonId}").SendAsync("CriteriaUpdated");

            return Ok(new { message = "Criterion added successfully.", id = criterion.Id });
        }

        [HttpDelete("criteria/{criterionId}")]
        public async Task<IActionResult> DeleteCriterion(Guid hackathonId, Guid criterionId)
        {
            var member = await GetCurrentMemberAsync(hackathonId);
            if (member == null || member.Role != MemberRole.Admin)
                return Forbid("Only administrators can delete judging criteria.");

            var criterion = await _context.JudgingCriteria
                .FirstOrDefaultAsync(c => c.Id == criterionId && c.HackathonId == hackathonId);

            if (criterion == null) return NotFound("Criterion not found.");

            _context.JudgingCriteria.Remove(criterion);
            await _context.SaveChangesAsync();

            await _hubContext.Clients.Group($"hackathon-{hackathonId}").SendAsync("CriteriaUpdated");

            return Ok(new { message = "Criterion deleted successfully." });
        }


        // ======================================================================
        // 2. EVALUATION SHEET (Admin & Manager)
        // ======================================================================

        [HttpGet("judges")]
        public async Task<IActionResult> GetJudgesList(Guid hackathonId)
        {
            var member = await GetCurrentMemberAsync(hackathonId);
            if (member == null || member.Role == MemberRole.Participant) return Forbid();

            // Знаходимо всіх організаторів цього хакатону (Admin/Manager)
            var judges = await _context.HackathonMembers
                .Include(m => m.User)
                .Where(m => m.HackathonId == hackathonId && m.Role != MemberRole.Participant)
                .Select(m => new JudgeInfoDto
                {
                    JudgeId = m.Id,
                    Name = $"{m.User.FirstName} {m.User.LastName}",
                    Role = m.Role.ToString()
                })
                .ToListAsync();

            return Ok(judges);
        }

        [HttpGet("evaluations/{teamId}")]
        public async Task<IActionResult> GetTeamEvaluation(Guid hackathonId, Guid teamId, [FromQuery] Guid? judgeId)
        {
            var member = await GetCurrentMemberAsync(hackathonId);
            if (member == null || member.Role == MemberRole.Participant) return Forbid();

            // Якщо judgeId не передано, беремо ID поточного користувача (своя таблиця)
            var targetJudgeId = judgeId ?? member.Id;

            var scores = await _context.Scores
                .Where(s => s.TeamId == teamId && s.JudgeId == targetJudgeId)
                .Select(s => new ScoreDto
                {
                    CriterionId = s.CriterionId,
                    Points = s.Points
                })
                .ToListAsync();

            var feedback = await _context.JudgeFeedbacks
                .FirstOrDefaultAsync(f => f.TeamId == teamId && f.JudgeId == targetJudgeId);

            var result = new TeamEvaluationDto
            {
                TeamId = teamId,
                JudgeId = targetJudgeId,
                Scores = scores,
                Feedback = feedback?.Comment
            };

            return Ok(result);
        }

        [HttpPut("evaluations")]
        public async Task<IActionResult> SaveTeamEvaluation(Guid hackathonId, [FromBody] SaveEvaluationDto dto)
        {
            var member = await GetCurrentMemberAsync(hackathonId);
            if (member == null || member.Role == MemberRole.Participant) return Forbid();

            var team = await _context.Teams.FirstOrDefaultAsync(t => t.Id == dto.TeamId && t.HackathonId == hackathonId);
            if (team == null) return NotFound("Team not found.");

            // 1. Оновлення або додавання балів (Upsert логіка)
            var existingScores = await _context.Scores
                .Where(s => s.TeamId == dto.TeamId && s.JudgeId == member.Id)
                .ToListAsync();

            foreach (var inputScore in dto.Scores)
            {
                var current = existingScores.FirstOrDefault(s => s.CriterionId == inputScore.CriterionId);
                if (current != null)
                {
                    current.Points = inputScore.Points; // Оновлюємо
                }
                else
                {
                    // Додаємо новий
                    _context.Scores.Add(new Score
                    {
                        Id = Guid.NewGuid(),
                        TeamId = dto.TeamId,
                        JudgeId = member.Id,
                        CriterionId = inputScore.CriterionId,
                        Points = inputScore.Points
                    });
                }
            }

            // 2. Оновлення або додавання текстового відгуку
            var existingFeedback = await _context.JudgeFeedbacks
                .FirstOrDefaultAsync(f => f.TeamId == dto.TeamId && f.JudgeId == member.Id);

            if (!string.IsNullOrWhiteSpace(dto.Feedback))
            {
                if (existingFeedback != null)
                {
                    existingFeedback.Comment = dto.Feedback;
                }
                else
                {
                    _context.JudgeFeedbacks.Add(new JudgeFeedback
                    {
                        Id = Guid.NewGuid(),
                        TeamId = dto.TeamId,
                        JudgeId = member.Id,
                        Comment = dto.Feedback
                    });
                }
            }
            else if (existingFeedback != null)
            {
                // Якщо прислали пустий рядок, а відгук був — видаляємо його
                _context.JudgeFeedbacks.Remove(existingFeedback);
            }

            await _context.SaveChangesAsync();

            // Сповіщаємо інших, що оцінки оновилися (щоб Leaderboard перемалювався)
            await _hubContext.Clients.Group($"hackathon-{hackathonId}").SendAsync("LeaderboardUpdated");

            return Ok(new { message = "Evaluation saved successfully." });
        }


        // ======================================================================
        // 3. LEADERBOARD
        // ======================================================================

        [HttpGet("leaderboard")]
        public async Task<IActionResult> GetLeaderboard(Guid hackathonId, [FromQuery] Guid? trackId)
        {
            var member = await GetCurrentMemberAsync(hackathonId);
            if (member == null || member.Role == MemberRole.Participant) return Forbid();

            // 1. Отримуємо всі команди (опціонально фільтруємо за Треком)
            var teamsQuery = _context.Teams
                .Include(t => t.Track).ThenInclude(tr => tr.Category)
                .Where(t => t.HackathonId == hackathonId);

            if (trackId.HasValue)
            {
                teamsQuery = teamsQuery.Where(t => t.TrackId == trackId.Value);
            }

            var teams = await teamsQuery.ToListAsync();

            // 2. Отримуємо всі бали для цих команд та критерії
            var teamIds = teams.Select(t => t.Id).ToList();
            var allScores = await _context.Scores
                .Where(s => teamIds.Contains(s.TeamId))
                .ToListAsync();

            var allCriteria = await _context.JudgingCriteria
                .Where(c => c.HackathonId == hackathonId)
                .ToListAsync();

            var leaderboard = new List<LeaderboardTeamDto>();

            // 3. Обчислюємо середній бал для кожної команди
            foreach (var team in teams)
            {
                if (team.TrackId == null) continue; // Якщо команда без треку, її не можна оцінити

                var teamCriteria = allCriteria.Where(c => c.TrackId == team.TrackId).ToList();
                var teamScores = allScores.Where(s => s.TeamId == team.Id).ToList();

                double totalAverage = 0;
                var distinctJudgesCount = teamScores.Select(s => s.JudgeId).Distinct().Count();

                foreach (var criterion in teamCriteria)
                {
                    var criterionScores = teamScores.Where(s => s.CriterionId == criterion.Id).ToList();
                    if (criterionScores.Any())
                    {
                        var sum = criterionScores.Sum(s => s.Points);
                        var avg = sum / criterionScores.Count;
                        totalAverage += avg;
                    }
                }

                leaderboard.Add(new LeaderboardTeamDto
                {
                    TeamId = team.Id,
                    TeamName = team.Name,
                    TrackId = team.TrackId.Value,
                    TrackName = team.Track!.Category.Name,
                    RawAverage = totalAverage,
                    FinalScore = totalAverage, // Поки співпадає з RawAverage
                    EvaluatedByJudgesCount = distinctJudgesCount
                });
            }

            // Сортуємо від найбільшого балу до найменшого
            leaderboard = leaderboard.OrderByDescending(l => l.FinalScore).ToList();

            return Ok(leaderboard);
        }
    }
}