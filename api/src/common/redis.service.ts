import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private client: Redis | null = null;

  constructor(private readonly config: ConfigService) {
    const url = this.config.get<string>('REDIS_URL');
    if (url) {
      this.client = new Redis(url, { maxRetriesPerRequest: null });
    }
  }

  get isEnabled(): boolean {
    return this.client !== null;
  }

  async incrHourlyActions(userId: string, maxPerHour: number): Promise<{ ok: boolean; count: number }> {
    if (!this.client) {
      return { ok: true, count: 0 };
    }
    const hour = new Date();
    hour.setMinutes(0, 0, 0);
    const key = `rl:actions:${userId}:${hour.getTime()}`;
    const n = await this.client.incr(key);
    if (n === 1) {
      await this.client.expire(key, 7200);
    }
    return { ok: n <= maxPerHour, count: n };
  }

  /** Proof-of-attention: user opened target + heartbeats while app stays open */
  private taskSessionKey(userId: string, taskId: string) {
    return `ts:${userId}:${taskId}`;
  }

  async startTaskSession(userId: string, taskId: string): Promise<boolean> {
    if (!this.client) return false;
    const key = this.taskSessionKey(userId, taskId);
    const now = Date.now().toString();
    await this.client.hset(key, { started_at: now, hb: '0', vhb: '0', lb: now });
    await this.client.expire(key, 3600);
    return true;
  }

  async taskHeartbeat(userId: string, taskId: string, visible: boolean): Promise<void> {
    if (!this.client) return;
    const key = this.taskSessionKey(userId, taskId);
    const exists = await this.client.exists(key);
    if (!exists) return;
    await this.client.hincrby(key, 'hb', 1);
    if (visible) await this.client.hincrby(key, 'vhb', 1);
    await this.client.hset(key, 'lb', Date.now().toString());
  }

  async getTaskSession(
    userId: string,
    taskId: string,
  ): Promise<{ startedAt: number; hb: number; vhb: number } | null> {
    if (!this.client) return null;
    const key = this.taskSessionKey(userId, taskId);
    const h = await this.client.hgetall(key);
    if (!h || !h.started_at) return null;
    return {
      startedAt: Number(h.started_at),
      hb: Number(h.hb ?? 0),
      vhb: Number(h.vhb ?? 0),
    };
  }

  async clearTaskSession(userId: string, taskId: string): Promise<void> {
    if (!this.client) return;
    await this.client.del(this.taskSessionKey(userId, taskId));
  }

  async onModuleDestroy() {
    await this.client?.quit();
  }
}
