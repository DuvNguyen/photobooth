import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { DataSource } from 'typeorm';

@Controller()
export class AppController {
  private readonly startTime = Date.now();

  constructor(
    private readonly appService: AppService,
    private readonly dataSource: DataSource,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  async checkHealth() {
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
