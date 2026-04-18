import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type SystemSettingsDocument = HydratedDocument<SystemSettings>;

@Schema()
export class SystemSettings {
  @Prop({ default: 2 })
  rewardLike: number;

  @Prop({ default: 3 })
  rewardFollow: number;

  @Prop({ default: 1 })
  rewardView: number;

  @Prop({ default: 10 })
  minSessionSeconds: number;

  @Prop({ default: 20 })
  maxSessionSeconds: number;

  @Prop({ default: 50 })
  maxActionsPerHour: number;
}

export const SystemSettingsSchema = SchemaFactory.createForClass(SystemSettings);
