import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, Types } from 'mongoose';
import { Transaction, TransactionDocument, TxType } from './schemas/transaction.schema';

@Injectable()
export class TransactionsService {
  constructor(@InjectModel(Transaction.name) private readonly txModel: Model<TransactionDocument>) {}

  async log(
    userId: Types.ObjectId,
    type: TxType,
    amount: number,
    reason: string,
    meta?: Record<string, unknown>,
    session?: ClientSession,
  ) {
    const doc = new this.txModel({ userId, type, amount, reason, meta });
    return doc.save({ session });
  }

  async listForUser(userId: string, skip = 0, take = 100) {
    return this.txModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(take)
      .lean()
      .exec();
  }

  async economyStats() {
    const [earn, spend] = await Promise.all([
      this.txModel.aggregate([{ $match: { type: TxType.EARN } }, { $group: { _id: null, t: { $sum: '$amount' } } }]),
      this.txModel.aggregate([{ $match: { type: TxType.SPEND } }, { $group: { _id: null, t: { $sum: '$amount' } } }]),
    ]);
    return {
      totalEarnedVolume: earn[0]?.t ?? 0,
      totalSpentVolume: spend[0]?.t ?? 0,
    };
  }
}
