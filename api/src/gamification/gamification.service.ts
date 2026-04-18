import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { TransactionsService } from '../transactions/transactions.service';
import { TxType } from '../transactions/schemas/transaction.schema';
import { User, UserDocument } from '../users/schemas/user.schema';

const DAILY_BASE = 15;

@Injectable()
export class GamificationService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    private readonly transactionsService: TransactionsService,
  ) {}

  async claimDaily(user: UserDocument) {
    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);

    if (user.lastDailyClaimAt) {
      const lastClaim = new Date(user.lastDailyClaimAt);
      const lastStart = new Date(lastClaim);
      lastStart.setHours(0, 0, 0, 0);
      if (lastStart.getTime() === todayStart.getTime()) {
        throw new BadRequestException('Daily reward already claimed');
      }
    }

    let streak = 1;
    if (user.lastDailyClaimAt) {
      const yesterday = new Date(todayStart);
      yesterday.setDate(yesterday.getDate() - 1);
      const lastStart = new Date(user.lastDailyClaimAt);
      lastStart.setHours(0, 0, 0, 0);
      if (lastStart.getTime() === yesterday.getTime()) {
        streak = (user.streakDays ?? 0) + 1;
      }
    }

    const bonus = DAILY_BASE + Math.min(20, streak * 2);
    const uid = user._id as Types.ObjectId;

    await this.userModel.findByIdAndUpdate(uid, {
      $inc: { credits: bonus, totalEarned: bonus },
      streakDays: streak,
      lastDailyClaimAt: now,
    });
    await this.transactionsService.log(uid, TxType.EARN, bonus, 'daily_bonus', { streak });

    const fresh = await this.userModel.findById(uid).exec();
    return { credits: fresh?.credits ?? 0, streak, bonus };
  }
}
