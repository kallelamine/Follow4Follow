import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { ClientSession, Model, Types } from 'mongoose';
import { User, UserDocument, UserRole } from './schemas/user.schema';

function randomCode(len = 8) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private readonly userModel: Model<UserDocument>) {}

  async findById(id: string, session?: ClientSession): Promise<UserDocument | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return this.userModel.findById(id).session(session ?? null).exec();
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email: email.toLowerCase().trim() }).exec();
  }

  async findByGoogleId(googleId: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ googleId }).exec();
  }

  async createLocal(email: string, password: string, referredByCode?: string): Promise<UserDocument> {
    const hash = await bcrypt.hash(password, 12);
    let referredBy: Types.ObjectId | null = null;
    if (referredByCode) {
      const ref = await this.userModel.findOne({ referralCode: referredByCode }).exec();
      if (ref) referredBy = ref._id as Types.ObjectId;
    }
    const referralCode = `${randomCode(4)}-${randomCode(4)}`;
    const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
    const user = new this.userModel({
      email: email.toLowerCase().trim(),
      password: hash,
      credits: 50,
      referralCode,
      referredBy,
      role: adminEmail && email.toLowerCase().trim() === adminEmail ? UserRole.ADMIN : UserRole.USER,
    });
    await user.save();
    if (referredBy) {
      await this.userModel.findByIdAndUpdate(referredBy, { $inc: { credits: 25 } }).exec();
    }
    return user;
  }

  async createGoogleProfile(email: string, googleId: string): Promise<UserDocument> {
    const referralCode = `${randomCode(4)}-${randomCode(4)}`;
    const user = new this.userModel({
      email: email.toLowerCase().trim(),
      password: '',
      googleId,
      credits: 50,
      referralCode,
    });
    await user.save();
    return user;
  }

  async validatePassword(user: UserDocument, password: string): Promise<boolean> {
    if (!user.password) return false;
    return bcrypt.compare(password, user.password);
  }

  async incrementCredits(
    userId: Types.ObjectId,
    delta: number,
    track: 'earn' | 'spend' | null,
    session?: ClientSession,
  ): Promise<UserDocument | null> {
    const inc: Record<string, number> = { credits: delta };
    if (track === 'earn' && delta > 0) inc.totalEarned = delta;
    if (track === 'spend' && delta < 0) inc.totalSpent = -delta;
    return this.userModel.findByIdAndUpdate(userId, { $inc: inc }, { new: true, session }).exec();
  }

  async setLevel(userId: Types.ObjectId, level: number, session?: ClientSession) {
    return this.userModel.findByIdAndUpdate(userId, { level }, { new: true, session }).exec();
  }

  async addSuspicion(userId: Types.ObjectId, amount: number) {
    return this.userModel.findByIdAndUpdate(userId, { $inc: { suspicionScore: amount } }, { new: true }).exec();
  }

  async leaderboard(limit = 50) {
    return this.userModel
      .find({})
      .sort({ totalEarned: -1 })
      .limit(limit)
      .select('email credits level totalEarned streakDays')
      .lean()
      .exec();
  }

  async listAll(skip = 0, take = 50) {
    return this.userModel
      .find({})
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(take)
      .select('-password')
      .lean()
      .exec();
  }

  async countAll() {
    return this.userModel.countDocuments().exec();
  }

  isAdmin(user: UserDocument): boolean {
    return user.role === UserRole.ADMIN;
  }
}
