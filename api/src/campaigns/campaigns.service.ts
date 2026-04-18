import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, Types } from 'mongoose';
import { TransactionsService } from '../transactions/transactions.service';
import { TxType } from '../transactions/schemas/transaction.schema';
import { UsersService } from '../users/users.service';
import { ActionType, Campaign, CampaignDocument, CampaignStatus, Platform } from './schemas/campaign.schema';

export type CreateCampaignInput = {
  userId: string;
  platform: Platform;
  actionType: ActionType;
  targetUrl: string;
  totalCredits: number;
  costPerAction: number;
  niche?: string;
  country?: string;
};

@Injectable()
export class CampaignsService {
  constructor(
    @InjectModel(Campaign.name) private readonly campaignModel: Model<CampaignDocument>,
    private readonly usersService: UsersService,
    private readonly transactionsService: TransactionsService,
  ) {}

  async create(input: CreateCampaignInput) {
    const { totalCredits, costPerAction } = input;
    if (totalCredits < 1 || costPerAction < 1) {
      throw new BadRequestException('Invalid budget or cost');
    }
    if (totalCredits % costPerAction !== 0) {
      throw new BadRequestException('totalCredits must be divisible by costPerAction');
    }
    const uid = new Types.ObjectId(input.userId);
    const user = await this.usersService.findById(input.userId);
    if (!user) throw new NotFoundException('User not found');
    if (user.credits < totalCredits) {
      throw new BadRequestException('Insufficient credits');
    }

    const session = await this.campaignModel.db.startSession();
    try {
      await session.withTransaction(async () => {
        const fresh = await this.usersService.findById(input.userId, session);
        if (!fresh || fresh.credits < totalCredits) {
          throw new BadRequestException('Insufficient credits');
        }
        await this.usersService.incrementCredits(uid, -totalCredits, 'spend', session);
        await this.transactionsService.log(
          uid,
          TxType.SPEND,
          totalCredits,
          'campaign_budget',
          { platform: input.platform, actionType: input.actionType },
          session,
        );
        await this.campaignModel.create(
          [
            {
              userId: uid,
              platform: input.platform,
              actionType: input.actionType,
              targetUrl: input.targetUrl,
              totalCredits,
              remainingCredits: totalCredits,
              costPerAction,
              niche: input.niche ?? '',
              country: input.country ?? '',
              status: CampaignStatus.ACTIVE,
            },
          ],
          { session },
        );
      });
    } finally {
      await session.endSession();
    }

    return this.campaignModel.findOne({ userId: uid }).sort({ createdAt: -1 }).lean().exec();
  }

  async listMine(userId: string) {
    return this.campaignModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .lean()
      .exec();
  }

  async findById(id: string): Promise<CampaignDocument | null> {
    return this.campaignModel.findById(id).exec();
  }

  async setStatus(campaignId: string, status: CampaignStatus, session?: ClientSession) {
    return this.campaignModel.findByIdAndUpdate(campaignId, { status }, { new: true, session }).exec();
  }

  async pause(campaignId: string, ownerId?: string) {
    const c = await this.campaignModel.findById(campaignId).exec();
    if (!c) throw new NotFoundException('Campaign not found');
    if (ownerId && c.userId.toString() !== ownerId) {
      throw new BadRequestException('Not your campaign');
    }
    c.status = CampaignStatus.PAUSED;
    await c.save();
    return c;
  }
}
