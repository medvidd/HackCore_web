using HackCoreBack.Hubs;
using HackCoreBack.Models;
using HackCoreBack.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Npgsql;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");

var dataSourceBuilder = new NpgsqlDataSourceBuilder(connectionString);
dataSourceBuilder.MapEnum<EventType>("enm_event_type");
dataSourceBuilder.MapEnum<MemberRole>("enm_member_role");
dataSourceBuilder.MapEnum<NotificationType>("enm_notification_type");
dataSourceBuilder.MapEnum<KanbanTaskStatus>("enm_task_status");
dataSourceBuilder.MapEnum<TeamStatus>("enm_team_status");
dataSourceBuilder.MapEnum<TimerStatus>("enm_timer_status");
dataSourceBuilder.MapEnum<RequestStatus>("enm_request_status");
dataSourceBuilder.MapEnum<RequestSender>("enm_request_sender");
dataSourceBuilder.EnableDynamicJson();

var dataSource = dataSourceBuilder.Build();

builder.Services.AddDbContext<DbConfig>(options =>
    options.UseNpgsql(
        dataSource, 
        npgsqlOptions =>
        {
            // ЯВНО реєструємо всі Enum-и для PostgreSQL
            npgsqlOptions.MapEnum<EventType>("enm_event_type");
            npgsqlOptions.MapEnum<MemberRole>("enm_member_role");
            npgsqlOptions.MapEnum<NotificationType>("enm_notification_type");
            npgsqlOptions.MapEnum<KanbanTaskStatus>("enm_task_status");
            npgsqlOptions.MapEnum<TeamStatus>("enm_team_status");
            npgsqlOptions.MapEnum<TimerStatus>("enm_timer_status");
            npgsqlOptions.MapEnum<RequestStatus>("enm_request_status");
            npgsqlOptions.MapEnum<RequestSender>("enm_request_sender");
        }
    ));

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAngular", policy =>
    {
        policy.WithOrigins("http://localhost:4200")
              .AllowAnyMethod()
              .AllowAnyHeader()
              .AllowCredentials();
    });
});

builder.Services.AddScoped<TokenService>();

builder.Services.AddControllers();
builder.Services.AddSignalR();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"]!))
        };
    });

builder.Services.AddAuthorization();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseRouting();
app.UseCors("AllowAngular");
app.UseAuthentication();
app.UseAuthorization();
app.MapHub<HackathonHub>("/hackathonHub");
app.MapControllers();

app.Run();