import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type CampaignDocument = HydratedDocument<Campaign>;

export enum CampaignStatus {
  ACTIVE = 'active',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum Platform {
  INSTAGRAM = 'instagram',
  TIKTOK = 'tiktok',
  YOUTUBE = 'youtube',
  TWITTER = 'twitter',
  OTHER = 'other',
}

export enum ActionType {
  LIKE = 'like',
  FOLLOW = 'follow',
  VIEW = 'view',
}

@Schema({ timestamps: true })
export class Campaign {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ enum: Platform, required: true })
  platform: Platform;

  @Prop({ enum: ActionType, required: true })
  actionType: ActionType;

  @Prop({ required: true, trim: true })
  targetUrl: string;

  @Prop({ default: '' })
  niche: string;

  @Prop({ default: '' })
  country: string;

  @Prop({ required: true, min: 1 })
  totalCredits: number;

  @Prop({ required: true, min: 0 })
  remainingCredits: number;

  @Prop({ required: true, min: 1 })
  costPerAction: number;

  @Prop({ enum: CampaignStatus, default: CampaignStatus.ACTIVE })
  status: CampaignStatus;

  createdAt?: Date;
}

export const CampaignSchema = SchemaFactory.createForClass(Campaign);
