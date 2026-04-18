import { Body, Controller, Get, Post, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { IsEnum, IsNumber, IsOptional, IsString, IsUrl, Min } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayloadUser } from '../common/decorators/current-user.decorator';
import { ActionType, Platform } from './schemas/campaign.schema';
import { CampaignsService } from './campaigns.service';

class CreateCampaignDto {
  @IsEnum(Platform)
  platform: Platform;

  @IsEnum(ActionType)
  actionType: ActionType;

  @IsString()
  @IsUrl({ require_protocol: true })
  targetUrl: string;

  @IsNumber()
  @Min(1)
  totalCredits: number;

  @IsNumber()
  @Min(1)
  costPerAction: number;

  @IsOptional()
  @IsString()
  niche?: string;

  @IsOptional()
  @IsString()
  country?: string;
}

@Controller('campaigns')
@UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
export class CampaignsController {
  constructor(private readonly campaigns: CampaignsService) {}

  @Post('create')
  @UseGuards(JwtAuthGuard)
  async create(@CurrentUser() u: JwtPayloadUser, @Body() dto: CreateCampaignDto) {
    return this.campaigns.create({
      userId: u.sub,
      platform: dto.platform,
      actionType: dto.actionType,
      targetUrl: dto.targetUrl,
      totalCredits: dto.totalCredits,
      costPerAction: dto.costPerAction,
      niche: dto.niche,
      country: dto.country,
    });
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  async my(@CurrentUser() u: JwtPayloadUser) {
    return this.campaigns.listMine(u.sub);
  }
}
