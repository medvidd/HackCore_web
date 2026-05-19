using BCrypt.Net;
using HackCoreBack.DTOs;
using HackCoreBack.Models;
using HackCoreBack.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HackCoreBack.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly DbConfig _context;
        private readonly TokenService _tokenService;

        public AuthController(DbConfig context, TokenService tokenService)
        {
            _context = context;
            _tokenService = tokenService;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register(UserRegisterDto request)
        {
            if (await _context.Users.AnyAsync(u => u.Email == request.Email))
            {
                return BadRequest(new { message = "A user with this email already exists." });
            }

            var user = new User
            {
                FirstName = request.FirstName,
                LastName = request.LastName,
                Email = request.Email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
                PhoneNumber = request.PhoneNumber,
                Birthday = request.Birthday
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync();
            var token = _tokenService.GenerateToken(user);

            return Ok(new { message = "Registration successful!", token });
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login(UserLoginDto request)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == request.Email);
            if (user == null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
                return Unauthorized(new { message = "Incorrect email or password." });

            var token = _tokenService.GenerateToken(user);

            return Ok(new { message = "Login successful!", token });
        }
    }
}