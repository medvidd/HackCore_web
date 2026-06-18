using HackCoreBack.Models;
using Microsoft.AspNetCore.SignalR;
using static System.Runtime.InteropServices.JavaScript.JSType;

namespace HackCoreBack.Hubs
{
    public class HackathonHub : Hub
    {
        public async Task JoinHackathonGroup(string hackathonId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"hackathon-{hackathonId}");
        }

        public async Task LeaveHackathonGroup(string hackathonId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"hackathon-{hackathonId}");
        }

        public async Task JoinOrganizerGroup(string hackathonId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"hackathon-{hackathonId}-organizers");
        }

        public async Task LeaveOrganizerGroup(string hackathonId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"hackathon-{hackathonId}-organizers");
        }

        public async Task JoinTeamGroup(string teamId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"team-{teamId}");
        }

        public async Task LeaveTeamGroup(string teamId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"team-{teamId}");
        }

        public async Task JoinUserGroup(string userId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"user-{userId}");
        }

        public async Task LeaveUserGroup(string userId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"user-{userId}");
        }
    }
}