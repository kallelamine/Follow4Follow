import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
}

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ default: '' })
  password: string;

  @Prop({ default: '' })
  googleId: string;

  @Prop({ default: 0 })
  credits: number;

  @Prop({ default: 1 })
  level: number;

  @Prop({ default: 0 })
  totalEarned: number;

  @Prop({ default: 0 })
  totalSpent: number;

  @Prop({ enum: UserRole, default: UserRole.USER })
  role: UserRole;

  @Prop({ default: 0 })
  streakDays: number;

  @Prop({ type: Date })
  lastDailyClaimAt?: Date;

  @Prop({ default: '' })
  referralCode: string;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  referredBy: Types.ObjectId | null;

  @Prop({ default: 0 })
  suspicionScore: number;

  @Prop({ default: '' })
  lastDeviceFingerprint: string;

  createdAt?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);

UserSchema.index({ referralCode: 1 }, { unique: true, sparse: true });
