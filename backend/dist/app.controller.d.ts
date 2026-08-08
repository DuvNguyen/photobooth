import { AppService } from './app.service';
import { DataSource } from 'typeorm';
export declare class AppController {
    private readonly appService;
    private readonly dataSource;
    private readonly startTime;
    constructor(appService: AppService, dataSource: DataSource);
    getHello(): string;
    checkHealth(): Promise<{
        status: string;
        timestamp: string;
        uptimeSeconds: number;
        database: {
            status: string;
            latencyMs: number;
        };
        environment: string;
        version: string;
    }>;
}
