import { Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CampaignsService } from '../campaigns/campaigns.service';
import { CampaignStatus } from '../campaigns/schemas/campaign.schema';
import { TransactionsService } from '../transactions/transactions.service';
import { UserRole } from '../users/schemas/user.schema';
import { UsersService } from '../users/users.service';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(
    private readonly usersService: UsersService,
    private readonly transactions: TransactionsService,
    private readonly campaigns: CampaignsService,
  ) {}

  @Get('users')
  async listUsers(@Query('skip') skip = '0', @Query('take') take = '50') {
    const s = Number(skip) || 0;
    const t = Math.min(100, Number(take) || 50);
    const rows = await this.usersService.listAll(s, t);
    const total = await this.usersService.countAll();
    return { total, rows };
  }

  @Get('economy')
  async economy() {
    return this.transactions.economyStats();
  }

  @Patch('campaigns/:id/pause')
  async pauseCampaign(@Param('id') id: string) {
    return this.campaigns.pause(id);
  }

  @Patch('campaigns/:id/resume')
  async resumeCampaign(@Param('id') id: string) {
    return this.campaigns.setStatus(id, CampaignStatus.ACTIVE);
  }
}
