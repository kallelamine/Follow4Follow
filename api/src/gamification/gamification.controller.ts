import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayloadUser } from '../common/decorators/current-user.decorator';
import { UsersService } from '../users/users.service';
import { GamificationService } from './gamification.service';

@Controller('gamification')
export class GamificationController {
  constructor(
    private readonly gamification: GamificationService,
    private readonly users: UsersService,
  ) {}

  @Post('daily')
  @UseGuards(JwtAuthGuard)
  async daily(@CurrentUser() u: JwtPayloadUser) {
    const user = await this.users.findById(u.sub);
    if (!user) return null;
    return this.gamification.claimDaily(user);
  }

  @Get('leaderboard')
  async leaderboard() {
    const rows = await this.users.leaderboard(50);
    return rows.map((r) => ({
      email: maskEmail(r.email),
      credits: r.credits,
      level: r.level,
      totalEarned: r.totalEarned,
      streakDays: r.streakDays,
    }));
  }
}

function maskEmail(email: string) {
  const [a, d] = email.split('@');
  if (!d) return '***';
  return `${a.slice(0, 2)}***@${d}`;
}
