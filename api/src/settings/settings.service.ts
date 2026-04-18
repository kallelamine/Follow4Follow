import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SystemSettings, SystemSettingsDocument } from './schemas/system-settings.schema';

@Injectable()
export class SettingsService implements OnModuleInit {
  private cache: SystemSettingsDocument | null = null;

  constructor(
    @InjectModel(SystemSettings.name)
    private readonly settingsModel: Model<SystemSettingsDocument>,
  ) {}

  async onModuleInit() {
    await this.ensureDefaults();
  }

  private async ensureDefaults() {
    let doc = await this.settingsModel.findOne().exec();
    if (!doc) {
      doc = await this.settingsModel.create({});
    }
    this.cache = doc;
  }

  async get(): Promise<SystemSettingsDocument> {
    if (!this.cache) {
      this.cache = (await this.settingsModel.findOne().exec()) ?? (await this.settingsModel.create({}));
    }
    return this.cache;
  }

  async update(partial: Partial<SystemSettings>) {
    const doc = await this.settingsModel.findOneAndUpdate({}, { $set: partial }, { new: true, upsert: true }).exec();
    this.cache = doc;
    return doc;
  }
}
