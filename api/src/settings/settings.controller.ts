import { Body, Controller, Get, Patch, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { IsNumber, Min } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { UserRole } from '../users/schemas/user.schema';
import { SettingsService } from './settings.service';

class PatchRewardsDto {
  @IsNumber()
  @Min(0)
  rewardLike: number;

  @IsNumber()
  @Min(0)
  rewardFollow: number;

  @IsNumber()
  @Min(0)
  rewardView: number;

  @IsNumber()
  @Min(1)
  minSessionSeconds: number;

  @IsNumber()
  @Min(1)
  maxSessionSeconds: number;

  @IsNumber()
  @Min(1)
  maxActionsPerHour: number;
}

@Controller('settings')
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get('public')
  async publicRewards() {
    const s = await this.settings.get();
    return {
      rewardLike: s.rewardLike,
      rewardFollow: s.rewardFollow,
      rewardView: s.rewardView,
      minSessionSeconds: s.minSessionSeconds,
      maxSessionSeconds: s.maxSessionSeconds,
      maxActionsPerHour: s.maxActionsPerHour,
    };
  }

  @Patch('rewards')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async patchRewards(@Body() dto: PatchRewardsDto) {
    return this.settings.update(dto);
  }
}
