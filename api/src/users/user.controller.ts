import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayloadUser } from '../common/decorators/current-user.decorator';
import { UsersService } from './users.service';

@Controller('user')
export class UserController {
  constructor(private readonly users: UsersService) {}

  @Get('balance')
  @UseGuards(JwtAuthGuard)
  async balance(@CurrentUser() u: JwtPayloadUser) {
    const user = await this.users.findById(u.sub);
    if (!user) return null;
    return {
      credits: user.credits,
      level: user.level,
      streakDays: user.streakDays,
      totalEarned: user.totalEarned,
      totalSpent: user.totalSpent,
      referralCode: user.referralCode,
    };
  }
}
