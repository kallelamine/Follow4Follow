import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RedisService } from '../common/redis.service';
import { SettingsModule } from '../settings/settings.module';
import { TransactionsModule } from '../transactions/transactions.module';
import { UsersModule } from '../users/users.module';
import { Campaign, CampaignSchema } from '../campaigns/schemas/campaign.schema';
import { Task, TaskSchema } from './schemas/task.schema';
import { TasksService } from './tasks.service';
import { TasksController } from './tasks.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Task.name, schema: TaskSchema },
      { name: Campaign.name, schema: CampaignSchema },
    ]),
    UsersModule,
    TransactionsModule,
    SettingsModule,
  ],
  providers: [TasksService, RedisService],
  controllers: [TasksController],
  exports: [TasksService],
})
export class TasksModule {}
