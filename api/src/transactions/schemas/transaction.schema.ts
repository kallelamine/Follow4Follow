import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type TransactionDocument = HydratedDocument<Transaction>;

export enum TxType {
  EARN = 'earn',
  SPEND = 'spend',
}

@Schema({ timestamps: true })
export class Transaction {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ enum: TxType, required: true })
  type: TxType;

  @Prop({ required: true })
  amount: number;

  @Prop({ required: true, trim: true })
  reason: string;

  @Prop({ type: Object, default: {} })
  meta?: Record<string, unknown>;

  createdAt?: Date;
}

export const TransactionSchema = SchemaFactory.createForClass(Transaction);
