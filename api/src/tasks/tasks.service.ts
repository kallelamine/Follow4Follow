import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { RedisService } from '../common/redis.service';
import { SettingsService } from '../settings/settings.service';
import { TransactionsService } from '../transactions/transactions.service';
import { TxType } from '../transactions/schemas/transaction.schema';
import { UsersService } from '../users/users.service';
import { UserDocument } from '../users/schemas/user.schema';
import { Campaign, CampaignDocument, CampaignStatus } from '../campaigns/schemas/campaign.schema';
import { Task, TaskDocument, TaskStatus } from './schemas/task.schema';
import {
  ENGAGEMENT_HEARTBEAT_INTERVAL_SEC,
  requiredHeartbeats,
  requiredVisibleHeartbeats,
} from './task-engagement.constants';

function randInt(min: number, max: number) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

type EngagementMem = { startedAt: number; hb: number; vhb: number };

@Injectable()
export class TasksService {
  /** In-memory engagement when Redis is off (single-instance dev only). */
  private readonly engagementMem = new Map<string, EngagementMem>();

  constructor(
    @InjectModel(Task.name) private readonly taskModel: Model<TaskDocument>,
    @InjectModel(Campaign.name) private readonly campaignModel: Model<CampaignDocument>,
    private readonly usersService: UsersService,
    private readonly transactionsService: TransactionsService,
    private readonly settingsService: SettingsService,
    private readonly redis: RedisService,
  ) {}

  private eKey(userId: string, taskId: string) {
    return `${userId}:${taskId}`;
  }

  async startEngagementSession(user: UserDocument, taskId: string) {
    const task = await this.taskModel.findById(taskId).exec();
    if (!task || task.assignedTo.toString() !== user._id.toString()) {
      throw new NotFoundException('Task not found');
    }
    if (task.status !== TaskStatus.ASSIGNED) {
      throw new BadRequestException('Task is not active');
    }
    const uid = user._id.toString();
    if (this.redis.isEnabled) {
      await this.redis.startTaskSession(uid, taskId);
    } else {
      this.engagementMem.set(this.eKey(uid, taskId), { startedAt: Date.now(), hb: 0, vhb: 0 });
    }
    return {
      ok: true as const,
      heartbeatIntervalSec: ENGAGEMENT_HEARTBEAT_INTERVAL_SEC,
      degraded: !this.redis.isEnabled,
    };
  }

  async recordEngagementHeartbeat(user: UserDocument, taskId: string, visible: boolean) {
    const task = await this.taskModel.findById(taskId).exec();
    if (!task || task.assignedTo.toString() !== user._id.toString() || task.status !== TaskStatus.ASSIGNED) {
      throw new NotFoundException('Task not found');
    }
    const uid = user._id.toString();
    if (this.redis.isEnabled) {
      await this.redis.taskHeartbeat(uid, taskId, visible);
    } else {
      const k = this.eKey(uid, taskId);
      const cur = this.engagementMem.get(k);
      if (!cur) return { ok: false as const };
      cur.hb += 1;
      if (visible) cur.vhb += 1;
      this.engagementMem.set(k, cur);
    }
    return { ok: true as const };
  }

  async getEngagementStatus(user: UserDocument, taskId: string) {
    const task = await this.taskModel.findById(taskId).exec();
    if (!task || task.assignedTo.toString() !== user._id.toString() || task.status !== TaskStatus.ASSIGNED) {
      throw new NotFoundException('Task not found');
    }
    const uid = user._id.toString();
    let hb = 0;
    let vhb = 0;
    if (this.redis.isEnabled) {
      const s = await this.redis.getTaskSession(uid, taskId);
      if (s) {
        hb = s.hb;
        vhb = s.vhb;
      }
    } else {
      const m = this.engagementMem.get(this.eKey(uid, taskId));
      if (m) {
        hb = m.hb;
        vhb = m.vhb;
      }
    }
    const needHb = requiredHeartbeats(task.minSessionSeconds);
    const needV = requiredVisibleHeartbeats(needHb);
    return {
      heartbeatIntervalSec: ENGAGEMENT_HEARTBEAT_INTERVAL_SEC,
      heartbeats: hb,
      visibleHeartbeats: vhb,
      requiredHeartbeats: needHb,
      requiredVisibleHeartbeats: needV,
      engagementOk: hb >= needHb && vhb >= needV,
      degraded: !this.redis.isEnabled,
    };
  }

  private async assertEngagementVerified(task: TaskDocument, userId: string) {
    let hb = 0;
    let vhb = 0;
    if (this.redis.isEnabled) {
      const s = await this.redis.getTaskSession(userId, task._id.toString());
      if (!s) {
        throw new BadRequestException(
          'Engagement not started. Use “Open target” first and keep this tab open (heartbeats required).',
        );
      }
      hb = s.hb;
      vhb = s.vhb;
    } else {
      const m = this.engagementMem.get(this.eKey(userId, task._id.toString()));
      if (!m) {
        throw new BadRequestException(
          'Engagement not started. Use “Open target” first and keep this tab open (heartbeats required).',
        );
      }
      hb = m.hb;
      vhb = m.vhb;
    }
    const needHb = requiredHeartbeats(task.minSessionSeconds);
    const needV = requiredVisibleHeartbeats(needHb);
    if (hb < needHb) {
      throw new BadRequestException(
        `Engagement proof incomplete (${hb}/${needHb} heartbeats). Keep this page open ~${ENGAGEMENT_HEARTBEAT_INTERVAL_SEC}s apart.`,
      );
    }
    if (vhb < needV) {
      throw new BadRequestException(
        `Visible-tab proof too low (${vhb}/${needV}). Switch back to this app tab a few times while you perform the action.`,
      );
    }
  }

  private async clearEngagement(userId: string, taskId: string) {
    if (this.redis.isEnabled) {
      await this.redis.clearTaskSession(userId, taskId);
    } else {
      this.engagementMem.delete(this.eKey(userId, taskId));
    }
  }

  async getNextTask(
    user: UserDocument,
    ip: string,
    deviceFingerprint: string,
  ): Promise<{ task: TaskDocument; campaign: CampaignDocument } | null> {
    const uid = user._id as Types.ObjectId;
    const staleBefore = new Date(Date.now() - 45 * 60 * 1000);

    await this.taskModel
      .updateMany(
        { assignedTo: uid, status: TaskStatus.ASSIGNED, assignedAt: { $lt: staleBefore } },
        { status: TaskStatus.EXPIRED },
      )
      .exec();

    const existing = await this.taskModel
      .findOne({
        assignedTo: uid,
        status: TaskStatus.ASSIGNED,
        assignedAt: { $gte: staleBefore },
      })
      .exec();

    if (existing) {
      const camp = await this.campaignModel.findById(existing.campaignId).exec();
      if (
        camp &&
        camp.status === CampaignStatus.ACTIVE &&
        camp.remainingCredits >= existing.reward &&
        camp.userId.toString() !== uid.toString()
      ) {
        return { task: existing, campaign: camp };
      }
      existing.status = TaskStatus.EXPIRED;
      await existing.save();
    }

    const completedIds = await this.taskModel.distinct('campaignId', {
      assignedTo: uid,
      status: TaskStatus.COMPLETED,
    });

    const eligible = await this.campaignModel
      .find({
        status: CampaignStatus.ACTIVE,
        userId: { $ne: uid },
        remainingCredits: { $gte: 1 },
        _id: { $nin: completedIds },
      })
      .exec();

    const affordable = eligible.filter((c) => c.remainingCredits >= c.costPerAction);
    if (!affordable.length) {
      return null;
    }

    const campaign = affordable[Math.floor(Math.random() * affordable.length)];
    const settings = await this.settingsService.get();
    const minSec = randInt(settings.minSessionSeconds, settings.maxSessionSeconds);
    const assignedAt = new Date();
    const minCompleteAt = new Date(assignedAt.getTime() + minSec * 1000);

    const task = await this.taskModel.create({
      campaignId: campaign._id,
      assignedTo: uid,
      actionType: campaign.actionType,
      reward: campaign.costPerAction,
      status: TaskStatus.ASSIGNED,
      assignedAt,
      minCompleteAt,
      minSessionSeconds: minSec,
      ipAssigned: ip ?? '',
      deviceFingerprint: deviceFingerprint ?? '',
    });

    return { task, campaign };
  }

  async completeTask(
    user: UserDocument,
    taskId: string,
    clientDwellSeconds: number,
    ip: string,
    deviceFingerprint: string,
  ) {
    if (user.suspicionScore >= 100) {
      throw new ForbiddenException('Account restricted — contact support');
    }

    const settings = await this.settingsService.get();
    const rl = await this.redis.incrHourlyActions(user._id.toString(), settings.maxActionsPerHour);
    if (!rl.ok) {
      await this.usersService.addSuspicion(user._id as Types.ObjectId, 5);
      throw new BadRequestException('Hourly action limit reached — try again later');
    }

    const session = await this.taskModel.db.startSession();
    try {
      let result: { credits: number; task: TaskDocument } | null = null;
      await session.withTransaction(async () => {
        const task = await this.taskModel.findById(taskId).session(session).exec();
        if (!task || task.assignedTo.toString() !== user._id.toString()) {
          throw new NotFoundException('Task not found');
        }
        if (task.status !== TaskStatus.ASSIGNED) {
          throw new BadRequestException('Task already finished');
        }

        const now = new Date();
        if (now < task.minCompleteAt) {
          await this.usersService.addSuspicion(user._id as Types.ObjectId, 3);
          throw new BadRequestException('Minimum session time not met');
        }

        if (clientDwellSeconds + 2 < task.minSessionSeconds) {
          await this.usersService.addSuspicion(user._id as Types.ObjectId, 10);
          throw new BadRequestException('Session duration too short');
        }

        if (task.ipAssigned && ip && task.ipAssigned !== ip) {
          await this.usersService.addSuspicion(user._id as Types.ObjectId, 2);
        }
        if (task.deviceFingerprint && deviceFingerprint && task.deviceFingerprint !== deviceFingerprint) {
          await this.usersService.addSuspicion(user._id as Types.ObjectId, 3);
        }

        await this.assertEngagementVerified(task, user._id.toString());

        const campaign = await this.campaignModel.findById(task.campaignId).session(session).exec();
        if (!campaign || campaign.status !== CampaignStatus.ACTIVE) {
          throw new BadRequestException('Campaign unavailable');
        }
        if (campaign.remainingCredits < task.reward) {
          throw new BadRequestException('Campaign budget exhausted');
        }

        campaign.remainingCredits -= task.reward;
        if (campaign.remainingCredits < campaign.costPerAction) {
          campaign.status = CampaignStatus.COMPLETED;
        }
        await campaign.save({ session });

        task.status = TaskStatus.COMPLETED;
        task.completedAt = now;
        task.ipCompleted = ip ?? '';
        await task.save({ session });

        const uid = user._id as Types.ObjectId;
        await this.usersService.incrementCredits(uid, task.reward, 'earn', session);

        await this.transactionsService.log(
          uid,
          TxType.EARN,
          task.reward,
          'task_complete',
          { taskId: task._id.toString(), campaignId: campaign._id.toString() },
          session,
        );

        const fresh = await this.usersService.findById(user._id.toString(), session);
        const level = fresh ? Math.min(99, 1 + Math.floor((fresh.totalEarned ?? 0) / 500)) : 1;
        await this.usersService.setLevel(uid, level, session);

        result = { credits: fresh?.credits ?? user.credits + task.reward, task };
      });
      if (!result) throw new BadRequestException('Failed');
      await this.clearEngagement(user._id.toString(), taskId);
      return result;
    } finally {
      await session.endSession();
    }
  }

  async listRecentForUser(userId: string, take = 20) {
    return this.taskModel
      .find({ assignedTo: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .limit(take)
      .populate('campaignId', 'platform actionType targetUrl')
      .lean()
      .exec();
  }
}
