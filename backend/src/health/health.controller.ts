import { Controller, Get, Optional } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Controller('health')
export class HealthController {
  private readonly startTime = Date.now();

  constructor(@Optional() private readonly dataSource?: DataSource) {}

  @Get()
  async getHealth() {
    let dbStatus = 'disconnected';
    let dbLatencyMs = 0;

    try {
      if (this.dataSource && this.dataSource.isInitialized) {
        const start = Date.now();
        await this.dataSource.query('SELECT 1');
        dbLatencyMs = Date.now() - start;
        dbStatus = 'connected';
      }
    } catch {
      dbStatus = 'error';
    }

    const uptimeSeconds = Math.floor((Date.now() - this.startTime) / 1000);
    const isHealthy = dbStatus === 'connected';

    return {
      status: isHealthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      uptimeSeconds,
      database: {
        status: dbStatus,
        latencyMs: dbLatencyMs,
      },
      environment: process.env.NODE_ENV || 'development',
      version: '1.0.0',
    };
  }
}
