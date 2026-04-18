import {
  Body,
  Controller,
  Get,
  Headers,
  Ip,
  Post,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayloadUser } from '../common/decorators/current-user.decorator';
import { UsersService } from '../users/users.service';
import { TasksService } from './tasks.service';

class CompleteTaskDto {
  @IsString()
  taskId: string;

  @IsNumber()
  dwellSeconds: number;

  @IsOptional()
  @IsString()
  deviceFingerprint?: string;
}

class TaskIdDto {
  @IsString()
  taskId: string;
}

class HeartbeatDto {
  @IsString()
  taskId: string;

  @Type(() => Boolean)
  @IsBoolean()
  visible: boolean;
}

@Controller('tasks')
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class TasksController {
  constructor(
    private readonly tasks: TasksService,
    private readonly users: UsersService,
  ) {}

  @Post('session/start')
  @UseGuards(JwtAuthGuard)
  async startSession(@CurrentUser() u: JwtPayloadUser, @Body() dto: TaskIdDto) {
    const user = await this.users.findById(u.sub);
    if (!user) return null;
    return this.tasks.startEngagementSession(user, dto.taskId);
  }

  @Post('session/heartbeat')
  @UseGuards(JwtAuthGuard)
  async heartbeat(@CurrentUser() u: JwtPayloadUser, @Body() dto: HeartbeatDto) {
    const user = await this.users.findById(u.sub);
    if (!user) return null;
    return this.tasks.recordEngagementHeartbeat(user, dto.taskId, dto.visible);
  }

  @Get('session/status')
  @UseGuards(JwtAuthGuard)
  async sessionStatus(@CurrentUser() u: JwtPayloadUser, @Query('taskId') taskId: string) {
    const user = await this.users.findById(u.sub);
    if (!user || !taskId) return null;
    return this.tasks.getEngagementStatus(user, taskId);
  }

  @Get('get')
  @UseGuards(JwtAuthGuard)
  async get(
    @CurrentUser() u: JwtPayloadUser,
    @Ip() ip: string,
    @Headers('x-device-fp') fp: string | undefined,
  ) {
    const user = await this.users.findById(u.sub);
    if (!user) return null;
    const pair = await this.tasks.getNextTask(user, ip ?? '', fp ?? '');
    if (!pair) return { task: null };
    const { task, campaign } = pair;
    return {
      task: {
        id: task._id.toString(),
        actionType: task.actionType,
        reward: task.reward,
        assignedAt: task.assignedAt,
        minCompleteAt: task.minCompleteAt,
        minSessionSeconds: task.minSessionSeconds,
      },
      campaign: {
        id: campaign._id.toString(),
        platform: campaign.platform,
        actionType: campaign.actionType,
        targetUrl: campaign.targetUrl,
      },
    };
  }

  @Post('complete')
  @UseGuards(JwtAuthGuard)
  async complete(
    @CurrentUser() u: JwtPayloadUser,
    @Body() dto: CompleteTaskDto,
    @Ip() ip: string,
    @Headers('x-device-fp') fp: string | undefined,
  ) {
    const user = await this.users.findById(u.sub);
    if (!user) return null;
    return this.tasks.completeTask(user, dto.taskId, dto.dwellSeconds, ip ?? '', dto.deviceFingerprint ?? fp ?? '');
  }
}
