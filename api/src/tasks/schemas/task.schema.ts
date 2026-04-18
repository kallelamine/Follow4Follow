import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type TaskDocument = HydratedDocument<Task>;

export enum TaskStatus {
  ASSIGNED = 'assigned',
  COMPLETED = 'completed',
  EXPIRED = 'expired',
  REJECTED = 'rejected',
}

@Schema({ timestamps: true })
export class Task {
  @Prop({ type: Types.ObjectId, ref: 'Campaign', required: true, index: true })
  campaignId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  assignedTo: Types.ObjectId;

  @Prop({ required: true })
  actionType: string;

  @Prop({ required: true, min: 1 })
  reward: number;

  @Prop({ enum: TaskStatus, default: TaskStatus.ASSIGNED })
  status: TaskStatus;

  @Prop({ type: Date, required: true })
  assignedAt: Date;

  @Prop({ type: Date })
  completedAt?: Date;

  /** Earliest instant the task may be completed (anti-cheat min dwell) */
  @Prop({ type: Date, required: true })
  minCompleteAt: Date;

  @Prop({ default: 20 })
  minSessionSeconds: number;

  @Prop({ default: '' })
  ipAssigned: string;

  @Prop({ default: '' })
  ipCompleted: string;

  @Prop({ default: '' })
  deviceFingerprint: string;

  createdAt?: Date;
}

export const TaskSchema = SchemaFactory.createForClass(Task);

TaskSchema.index({ campaignId: 1, assignedTo: 1, status: 1 });
