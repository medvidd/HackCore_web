namespace HackCoreBack.Models;

public enum MemberRole { Admin, Manager, Participant }
public enum TeamStatus { Pending, Approved, Rejected }
public enum KanbanTaskStatus { ToDo, InProgress, Done, Dropped }
public enum NotificationType { Announcement, HelpRequest }
public enum EventType { General, Deadline, Meal, Workshop, Checkpoint }
public enum TimerStatus { NotStarted, Running, Paused, Finished }
public enum RequestStatus
{
    Pending,
    ApprovedByCaptain,
    ApprovedByParticipant,
    Rejected,
    Canceled
}

public enum RequestSender
{
    Candidate,
    Team
}