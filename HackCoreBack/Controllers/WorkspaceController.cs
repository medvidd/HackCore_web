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
    [Route("api/hackathons/{hackathonId}/workspace")]
    [Authorize]
    public class WorkspaceController : ControllerBase
    {
        private readonly DbConfig _context;
        private readonly IHubContext<HackathonHub> _hubContext;

        public WorkspaceController(DbConfig context, IHubContext<HackathonHub> hubContext)
        {
            _context = context;
            _hubContext = hubContext;
        }

        // ======================================================================
        // ДОПОМІЖНИЙ МЕТОД: Отримання поточного учасника та його команди
        // ======================================================================
        private async Task<(Participant? participant, Team? team)> GetCurrentUserContextAsync(Guid hackathonId)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
            if (!Guid.TryParse(userIdStr, out var userId)) return (null, null);

            var participant = await _context.Participants
                .Include(p => p.Member)
                .FirstOrDefaultAsync(p => p.Member.HackathonId == hackathonId && p.Member.UserId == userId);

            if (participant?.TeamId == null) return (participant, null);

            var team = await _context.Teams
                .Include(t => t.Track) // Щоб дістати MainTaskGuidelines
                .FirstOrDefaultAsync(t => t.Id == participant.TeamId);

            return (participant, team);
        }


        // ======================================================================
        // 1. GET: Отримати весь стан дошки (Brief, Links, Tasks)
        // ======================================================================
        [HttpGet]
        public async Task<IActionResult> GetWorkspaceBoard(Guid hackathonId)
        {
            var (participant, team) = await GetCurrentUserContextAsync(hackathonId);

            if (participant == null) return Forbid("You are not a member of this hackathon.");
            if (team == null) return BadRequest(new { message = "You must be in a team to access the workspace." });

            // Спочатку завантажуємо дані з бази в пам'ять сервера
            var tasksDb = await _context.KanbanTasks
                .Include(t => t.Assignee).ThenInclude(a => a.User)
                .Where(t => t.TeamId == team.Id)
                .OrderBy(t => t.OrderIndex)
                .ToListAsync();

            // Тепер безпечно мапимо статуси у ті рядки, що очікує Angular
            var tasks = tasksDb.Select(t => new WorkspaceTaskDto
            {
                Id = t.Id,
                Title = t.Title,
                Description = t.Description,
                Status = t.Status switch
                {
                    KanbanTaskStatus.ToDo => "todo",
                    KanbanTaskStatus.InProgress => "inprogress",
                    KanbanTaskStatus.Done => "done",
                    KanbanTaskStatus.Dropped => "dropped",
                    _ => "todo"
                },
                OrderIndex = t.OrderIndex,
                AssigneeId = t.AssigneeId,
                AssigneeName = t.Assignee != null ? $"{t.Assignee.User.FirstName} {t.Assignee.User.LastName}" : null
            }).ToList();

            var teamMembers = await _context.Participants
                .Include(p => p.Member).ThenInclude(m => m.User)
                .Where(p => p.TeamId == team.Id)
                .Select(p => new WorkspaceTeamMemberDto
                {
                    Id = p.Member.Id,
                    Name = $"{p.Member.User.FirstName} {p.Member.User.LastName}"
                })
                .ToListAsync();

            var response = new WorkspaceBoardDto
            {
                MainTaskGuidelines = team.Track?.MainTaskGuidelines,
                TeamId = team.Id,
                Resources = new ProjectResourcesDto
                {
                    Github = team.Links.Github,
                    Figma = team.Links.Figma
                },
                Tasks = tasks,
                TeamMembers = teamMembers
            };

            return Ok(response);
        }

        // ======================================================================
        // 2. PUT: Оновити посилання проєкту (Resources)
        // ======================================================================
        [HttpPut("resources")]
        public async Task<IActionResult> UpdateResources(Guid hackathonId, [FromBody] ProjectResourcesDto dto)
        {
            var (participant, team) = await GetCurrentUserContextAsync(hackathonId);
            if (team == null) return BadRequest("No team assigned.");

            team.Links.Github = dto.Github;
            team.Links.Figma = dto.Figma;

            await _context.SaveChangesAsync();

            // Відправляємо оновлення ТІЛЬКИ учасникам цієї команди
            await _hubContext.Clients.Group($"team-{team.Id}").SendAsync("WorkspaceResourcesUpdated", dto);

            return Ok(new { message = "Resources updated successfully." });
        }


        // ======================================================================
        // 3. POST: Створити нове завдання
        // ======================================================================
        [HttpPost("tasks")]
        public async Task<IActionResult> CreateTask(Guid hackathonId, [FromBody] SaveWorkspaceTaskDto dto)
        {
            var (participant, team) = await GetCurrentUserContextAsync(hackathonId);
            if (team == null) return BadRequest("No team assigned.");

            if (!Enum.TryParse<KanbanTaskStatus>(dto.Status.Replace("_", ""), true, out var statusEnum))
                return BadRequest("Invalid task status.");

            // Знаходимо максимальний індекс у цій колонці, щоб додати таску в кінець
            var maxOrder = await _context.KanbanTasks
                .Where(t => t.TeamId == team.Id && t.Status == statusEnum)
                .MaxAsync(t => (int?)t.OrderIndex) ?? -1;

            var newTask = new KanbanTask
            {
                Id = Guid.NewGuid(),
                TeamId = team.Id,
                Title = dto.Title,
                Description = dto.Description,
                AssigneeId = dto.AssigneeId,
                Status = statusEnum,
                OrderIndex = maxOrder + 1
            };

            _context.KanbanTasks.Add(newTask);
            await _context.SaveChangesAsync();

            // Підтягуємо ім'я виконавця для відправки по SignalR
            string? assigneeName = null;
            if (newTask.AssigneeId.HasValue)
            {
                var user = await _context.HackathonMembers
                    .Include(m => m.User)
                    .Where(m => m.Id == newTask.AssigneeId)
                    .Select(m => $"{m.User.FirstName} {m.User.LastName}")
                    .FirstOrDefaultAsync();
                assigneeName = user;
            }

            var taskDto = new WorkspaceTaskDto
            {
                Id = newTask.Id,
                Title = newTask.Title,
                Description = newTask.Description,
                Status = dto.Status,
                OrderIndex = newTask.OrderIndex,
                AssigneeId = newTask.AssigneeId,
                AssigneeName = assigneeName
            };

            await _hubContext.Clients.Group($"team-{team.Id}").SendAsync("WorkspaceTaskCreated", taskDto);

            return Ok(taskDto);
        }


        // ======================================================================
        // 4. PUT: Редагувати існуюче завдання
        // ======================================================================
        [HttpPut("tasks/{taskId}")]
        public async Task<IActionResult> UpdateTask(Guid hackathonId, Guid taskId, [FromBody] SaveWorkspaceTaskDto dto)
        {
            var (participant, team) = await GetCurrentUserContextAsync(hackathonId);
            if (team == null) return BadRequest("No team assigned.");

            var task = await _context.KanbanTasks.FirstOrDefaultAsync(t => t.Id == taskId && t.TeamId == team.Id);
            if (task == null) return NotFound("Task not found.");

            if (!Enum.TryParse<KanbanTaskStatus>(dto.Status.Replace("_", ""), true, out var statusEnum))
                return BadRequest("Invalid task status.");

            task.Title = dto.Title;
            task.Description = dto.Description;
            task.AssigneeId = dto.AssigneeId;
            task.Status = statusEnum;

            await _context.SaveChangesAsync();

            // Відправляємо SignalR івент. Фронтенд просто оновить дані цієї картки
            await _hubContext.Clients.Group($"team-{team.Id}").SendAsync("WorkspaceTaskUpdated", taskId, dto);

            return Ok(new { message = "Task updated successfully." });
        }


        // ======================================================================
        // 5. DELETE: Видалити завдання
        // ======================================================================
        [HttpDelete("tasks/{taskId}")]
        public async Task<IActionResult> DeleteTask(Guid hackathonId, Guid taskId)
        {
            var (participant, team) = await GetCurrentUserContextAsync(hackathonId);
            if (team == null) return BadRequest("No team assigned.");

            var task = await _context.KanbanTasks.FirstOrDefaultAsync(t => t.Id == taskId && t.TeamId == team.Id);
            if (task == null) return NotFound("Task not found.");

            _context.KanbanTasks.Remove(task);
            await _context.SaveChangesAsync();

            await _hubContext.Clients.Group($"team-{team.Id}").SendAsync("WorkspaceTaskDeleted", taskId);

            return Ok(new { message = "Task deleted successfully." });
        }


        // ======================================================================
        // 6. PATCH: Зберегти порядок карток (Drag & Drop)
        // ======================================================================
        [HttpPatch("tasks/reorder")]
        public async Task<IActionResult> ReorderTasks(Guid hackathonId, [FromBody] ReorderTasksDto dto)
        {
            var (participant, team) = await GetCurrentUserContextAsync(hackathonId);
            if (team == null) return BadRequest("No team assigned.");

            var taskIds = dto.Tasks.Select(t => t.TaskId).ToList();

            var tasksToUpdate = await _context.KanbanTasks
                .Where(t => t.TeamId == team.Id && taskIds.Contains(t.Id))
                .ToListAsync();

            foreach (var t in tasksToUpdate)
            {
                var updateInfo = dto.Tasks.First(x => x.TaskId == t.Id);

                if (Enum.TryParse<KanbanTaskStatus>(updateInfo.Status.Replace("_", ""), true, out var newStatus))
                {
                    t.Status = newStatus;
                    t.OrderIndex = updateInfo.OrderIndex;
                }
            }

            await _context.SaveChangesAsync();

            // Сповіщаємо інших учасників команди, щоб у них картки перемістилися
            await _hubContext.Clients.Group($"team-{team.Id}").SendAsync("WorkspaceTasksReordered", dto.Tasks);

            return Ok(new { message = "Tasks reordered successfully." });
        }
    }
}