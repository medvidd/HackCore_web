using HackCoreBack.Models;
using Microsoft.EntityFrameworkCore;
using Npgsql;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");

var dataSourceBuilder = new NpgsqlDataSourceBuilder(connectionString);
dataSourceBuilder.MapEnum<EventType>("enm_event_type");
dataSourceBuilder.MapEnum<MemberRole>("enm_member_role");
dataSourceBuilder.MapEnum<NotificationType>("enm_notification_type");
dataSourceBuilder.MapEnum<KanbanTaskStatus>("enm_task_status");
dataSourceBuilder.MapEnum<TeamStatus>("enm_team_status");
dataSourceBuilder.MapEnum<TimerStatus>("enm_timer_status");

var dataSource = dataSourceBuilder.Build();

builder.Services.AddDbContext<HackCoreBack.Models.DbConfig>(options =>
    options.UseNpgsql(dataSource));

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAngular", policy =>
    {
        policy.WithOrigins("http://localhost:4200")
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

//app.UseHttpsRedirection();
app.UseCors("AllowAngular");
app.UseAuthorization();
app.MapControllers();

app.Run();