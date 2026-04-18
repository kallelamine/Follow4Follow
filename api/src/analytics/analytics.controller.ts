import { Controller, Get, UseGuards } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayloadUser } from '../common/decorators/current-user.decorator';
import { Campaign, CampaignDocument } from '../campaigns/schemas/campaign.schema';
import { Task, TaskDocument, TaskStatus } from '../tasks/schemas/task.schema';
import { UsersService } from '../users/users.service';

@Controller('analytics')
export class AnalyticsController {
  constructor(
    @InjectModel(Campaign.name) private readonly campaigns: Model<CampaignDocument>,
    @InjectModel(Task.name) private readonly tasks: Model<TaskDocument>,
    private readonly users: UsersService,
  ) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() u: JwtPayloadUser) {
    const uid = u.sub;
    const oid = new Types.ObjectId(uid);
    const [campaigns, completedTasks, assignedOpen] = await Promise.all([
      this.campaigns.countDocuments({ userId: oid }).exec(),
      this.tasks.countDocuments({ assignedTo: uid, status: TaskStatus.COMPLETED }).exec(),
      this.tasks.countDocuments({ assignedTo: uid, status: TaskStatus.ASSIGNED }).exec(),
    ]);
    const user = await this.users.findById(uid);
    return {
      campaignsCreated: campaigns,
      tasksCompleted: completedTasks,
      tasksInProgress: assignedOpen,
      credits: user?.credits ?? 0,
      level: user?.level ?? 1,
      totalEarned: user?.totalEarned ?? 0,
      totalSpent: user?.totalSpent ?? 0,
    };
  }
}
